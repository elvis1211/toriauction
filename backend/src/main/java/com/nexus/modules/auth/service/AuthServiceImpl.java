package com.nexus.modules.auth.service;

import com.nexus.common.api.ApiResponse;
import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.auth.dto.*;
import com.nexus.modules.notification.EmailSender;
import com.nexus.modules.user.domain.AuthAuditEvent;
import com.nexus.modules.user.domain.OtpToken;
import com.nexus.modules.user.domain.RefreshTokenSession;
import com.nexus.modules.user.domain.User;
import com.nexus.modules.user.dto.UserProfileDTO;
import com.nexus.modules.user.repository.AuthAuditEventRepository;
import com.nexus.modules.user.repository.OtpTokenRepository;
import com.nexus.modules.user.repository.RefreshTokenSessionRepository;
import com.nexus.modules.user.repository.UserRepository;
import com.nexus.modules.policy.domain.PolicyVersion;
import com.nexus.modules.policy.domain.UserPolicyAcceptance;
import com.nexus.modules.policy.repository.PolicyVersionRepository;
import com.nexus.modules.policy.repository.UserPolicyAcceptanceRepository;
import com.nexus.modules.user.domain.Role;
import com.nexus.security.JwtTokenProvider;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@Service
public class AuthServiceImpl implements AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthServiceImpl.class);

    private final UserRepository userRepository;
    private final OtpTokenRepository otpTokenRepository;
    private final RefreshTokenSessionRepository sessionRepository;
    private final AuthAuditEventRepository auditEventRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final EmailSender emailSender;
    private final UserPolicyAcceptanceRepository userPolicyAcceptanceRepository;
    private final PolicyVersionRepository policyVersionRepository;
    private final com.nexus.modules.policy.repository.PolicyDocumentRepository policyDocuments;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${nexus.jwt.cookie-name:nexus_refresh_token}")
    private String cookieName;

    @Value("${nexus.jwt.cookie-secure:false}")
    private boolean cookieSecure;

    @Value("${nexus.jwt.cookie-same-site:Lax}")
    private String cookieSameSite;

    @Value("${nexus.otp.expiration-seconds:300}")
    private long otpExpirationSeconds;

    @Value("${nexus.otp.resend-cooldown-seconds:60}")
    private long otpResendCooldownSeconds;

    @Value("${nexus.otp.max-resend-count:5}")
    private int otpMaxResendCount;

    @Value("${nexus.otp.max-failed-attempts:3}")
    private int otpMaxFailedAttempts;

    public AuthServiceImpl(
            UserRepository userRepository,
            OtpTokenRepository otpTokenRepository,
            RefreshTokenSessionRepository sessionRepository,
            AuthAuditEventRepository auditEventRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider tokenProvider,
            EmailSender emailSender,
            UserPolicyAcceptanceRepository userPolicyAcceptanceRepository,
            PolicyVersionRepository policyVersionRepository,
            com.nexus.modules.policy.repository.PolicyDocumentRepository policyDocuments
    ) {
        this.userRepository = userRepository;
        this.otpTokenRepository = otpTokenRepository;
        this.sessionRepository = sessionRepository;
        this.auditEventRepository = auditEventRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
        this.emailSender = emailSender;
        this.userPolicyAcceptanceRepository = userPolicyAcceptanceRepository;
        this.policyVersionRepository = policyVersionRepository;
        this.policyDocuments = policyDocuments;
    }

    @Override
    @Transactional
    public ApiResponse<String> register(RegisterRequest req, HttpServletRequest request) {
        String normalizedEmail = normalizeEmail(req.getEmail());

        if (userRepository.existsByEmail(normalizedEmail)) {
            recordAudit(null, normalizedEmail, "REGISTER_FAILED", request, "Email already exists");
            throw new BusinessException(ErrorCode.USER_ALREADY_EXISTS);
        }

        final Role targetRole;
        if (req.getAccountType() != null && "SELLER".equalsIgnoreCase(req.getAccountType())) {
            targetRole = Role.SELLER;
        } else if (req.getAccountType() != null && !"BUYER".equalsIgnoreCase(req.getAccountType())) {
            recordAudit(null, normalizedEmail, "REGISTER_FAILED", request, "Invalid account type: " + req.getAccountType());
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ được phép đăng ký tài khoản thương mại BUYER hoặc SELLER. Không hỗ trợ đăng ký công khai quyền quản trị.");
        } else {
            targetRole = Role.BUYER;
        }

        var policies = new java.util.LinkedHashMap<String, com.nexus.modules.policy.domain.PolicyVersion>();
        for (String code : com.nexus.modules.policy.service.PolicyVisibility.registrationCodes(targetRole).stream().sorted().toList()) {
            policyDocuments.lockByCode(code).orElseThrow(() ->
                    new BusinessException(ErrorCode.CONFLICT, "Điều khoản bắt buộc chưa được cấu hình."));
            var version = policyVersionRepository.findLatestApprovedByPolicyCode(code)
                    .filter(v -> !v.getContentMd().isBlank())
                    .orElseThrow(() -> new BusinessException(ErrorCode.CONFLICT, "Điều khoản bắt buộc chưa có bản có hiệu lực. Hiện chưa thể đăng ký."));
            if (!Boolean.TRUE.equals(req.getAcceptedTerms()) || req.getPolicyVersions() == null
                    || !version.getVersionTag().equals(req.getPolicyVersions().get(code))) {
                throw new BusinessException(ErrorCode.CONFLICT, "Vui lòng đọc và chấp thuận đúng phiên bản điều khoản hiện hành.");
            }
            policies.put(code, version);
        }

        String userId = UUID.randomUUID().toString();
        String hashedPassword = passwordEncoder.encode(req.getPassword());
        User user = new User(userId, req.getName().trim(), normalizedEmail, hashedPassword, targetRole);
        userRepository.save(user);

        String clientIp = extractClientIp(request);
        String userAgent = request.getHeader(HttpHeaders.USER_AGENT);
        String context = "REGISTRATION_" + targetRole.name();
        policies.forEach((code, version) -> userPolicyAcceptanceRepository.save(new UserPolicyAcceptance(
                UUID.randomUUID().toString(), userId, version.getId(), code,
                version.getVersionTag(), targetRole.name(), clientIp, userAgent, context)));

        // Generate cryptographic 6-digit OTP
        String rawOtp = generateSecureNumericOtp();
        String otpHash = tokenProvider.hashToken(rawOtp);
        Instant expiresAt = Instant.now().plusSeconds(otpExpirationSeconds);

        OtpToken otpToken = new OtpToken(UUID.randomUUID().toString(), userId, otpHash, "REGISTRATION", expiresAt);
        otpTokenRepository.save(otpToken);

        CompletableFuture.runAsync(() -> {
            try {
                emailSender.sendOtpEmail(normalizedEmail, rawOtp);
            } catch (Exception e) {
                log.error("[AUTH] Background OTP email delivery failed for [{}]: {}", normalizedEmail, e.getMessage());
            }
        });
        recordAudit(userId, normalizedEmail, "REGISTER_SUCCESS", request, "Account registered as " + targetRole + "; OTP generated");

        return ApiResponse.ok("Đăng ký tài khoản thành công. Vui lòng kiểm tra email để xác minh mã OTP.");
    }

    @Override
    @Transactional(noRollbackFor = BusinessException.class)
    public ApiResponse<String> verifyOtp(VerifyOtpRequest req, HttpServletRequest request) {
        String normalizedEmail = normalizeEmail(req.getEmail());
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy tài khoản với email này."));

        if (user.isVerified()) {
            return ApiResponse.ok("Tài khoản đã được xác minh trước đó.");
        }

        OtpToken otpToken = otpTokenRepository.findLatestActiveOtp(user.getId(), "REGISTRATION")
                .orElseThrow(() -> new BusinessException(ErrorCode.OTP_INVALID_OR_EXPIRED, "Không tìm thấy mã OTP hợp lệ hoặc mã đã được sử dụng."));

        Instant now = Instant.now();
        if (now.isAfter(otpToken.getExpiresAt())) {
            otpToken.setUsed(true);
            otpTokenRepository.save(otpToken);
            recordAudit(user.getId(), normalizedEmail, "OTP_EXPIRED", request, "OTP expired at " + otpToken.getExpiresAt());
            throw new BusinessException(ErrorCode.OTP_INVALID_OR_EXPIRED, "Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới.");
        }

        if (otpToken.getFailedAttempts() >= otpMaxFailedAttempts) {
            otpToken.setUsed(true);
            otpTokenRepository.save(otpToken);
            recordAudit(user.getId(), normalizedEmail, "OTP_FAILED", request, "Max failed attempts reached");
            throw new BusinessException(ErrorCode.OTP_INVALID_OR_EXPIRED, "Mã OTP đã bị vô hiệu do nhập sai quá 3 lần.");
        }

        String inputOtpHash = tokenProvider.hashToken(req.getOtp().trim());
        if (!inputOtpHash.equals(otpToken.getOtpCode())) {
            otpToken.setFailedAttempts(otpToken.getFailedAttempts() + 1);
            otpTokenRepository.save(otpToken);
            recordAudit(user.getId(), normalizedEmail, "OTP_FAILED", request, "Mismatched OTP code, attempt " + otpToken.getFailedAttempts());
            throw new BusinessException(ErrorCode.OTP_INVALID_OR_EXPIRED, "Mã OTP không chính xác.");
        }

        otpToken.setUsed(true);
        otpTokenRepository.save(otpToken);

        user.setVerified(true);
        userRepository.save(user);

        recordAudit(user.getId(), normalizedEmail, "OTP_VERIFIED", request, "Account successfully verified");
        return ApiResponse.ok("Xác minh tài khoản thành công. Bạn có thể đăng nhập ngay.");
    }

    @Override
    @Transactional(noRollbackFor = BusinessException.class)
    public ApiResponse<String> resendOtp(ResendOtpRequest req, HttpServletRequest request) {
        String normalizedEmail = normalizeEmail(req.getEmail());
        Optional<User> userOpt = userRepository.findByEmail(normalizedEmail);

        if (userOpt.isEmpty()) {
            // Obfuscate response to prevent user enumeration
            return ApiResponse.ok("Nếu email đã đăng ký, mã xác minh mới sẽ được gửi đến hộp thư của bạn.");
        }

        User user = userOpt.get();
        if (user.isVerified()) {
            return ApiResponse.ok("Tài khoản đã được xác minh. Bạn có thể đăng nhập trực tiếp.");
        }

        Optional<OtpToken> activeOtpOpt = otpTokenRepository.findLatestActiveOtp(user.getId(), "REGISTRATION");
        Instant now = Instant.now();

        if (activeOtpOpt.isPresent()) {
            OtpToken oldOtp = activeOtpOpt.get();
            if (oldOtp.getLastResendAt() != null) {
                long elapsedSeconds = Duration.between(oldOtp.getLastResendAt(), now).getSeconds();
                if (elapsedSeconds < otpResendCooldownSeconds) {
                    long waitSeconds = otpResendCooldownSeconds - elapsedSeconds;
                    throw new BusinessException(ErrorCode.OTP_COOLDOWN_ACTIVE,
                            "Vui lòng chờ thêm " + waitSeconds + " giây trước khi yêu cầu gửi lại mã.");
                }
            }

            if (oldOtp.getResendCount() >= otpMaxResendCount) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD,
                        "Bạn đã vượt quá số lần gửi lại mã OTP cho phép. Vui lòng liên hệ bộ phận hỗ trợ.");
            }

            oldOtp.setUsed(true);
            otpTokenRepository.save(oldOtp);
        }

        String rawOtp = generateSecureNumericOtp();
        String otpHash = tokenProvider.hashToken(rawOtp);
        Instant expiresAt = now.plusSeconds(otpExpirationSeconds);

        OtpToken newOtp = new OtpToken(UUID.randomUUID().toString(), user.getId(), otpHash, "REGISTRATION", expiresAt);
        newOtp.setResendCount(activeOtpOpt.map(o -> o.getResendCount() + 1).orElse(1));
        newOtp.setLastResendAt(now);
        otpTokenRepository.save(newOtp);

        CompletableFuture.runAsync(() -> {
            try {
                emailSender.sendOtpEmail(normalizedEmail, rawOtp);
            } catch (Exception e) {
                log.error("[AUTH] Background OTP resend delivery failed for [{}]: {}", normalizedEmail, e.getMessage());
            }
        });
        recordAudit(user.getId(), normalizedEmail, "OTP_SENT", request, "Resend OTP count " + newOtp.getResendCount());

        return ApiResponse.ok("Mã xác minh mới đã được gửi đến email của bạn.");
    }

    @Override
    @Transactional(noRollbackFor = BusinessException.class)
    public ApiResponse<AuthResponse> login(LoginRequest req, HttpServletRequest request, HttpServletResponse response) {
        String normalizedEmail = normalizeEmail(req.getEmail());
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> {
                    recordAudit(null, normalizedEmail, "LOGIN_FAILED", request, "User not found");
                    return new BusinessException(ErrorCode.INVALID_CREDENTIALS);
                });

        if (!passwordEncoder.matches(req.getPassword(), user.getPasswordHash())) {
            recordAudit(user.getId(), normalizedEmail, "LOGIN_FAILED", request, "Invalid password");
            throw new BusinessException(ErrorCode.INVALID_CREDENTIALS);
        }

        if (!user.isActive()) {
            recordAudit(user.getId(), normalizedEmail, "ACCOUNT_LOCKED", request, "Login attempt on inactive account");
            throw new BusinessException(ErrorCode.ACCOUNT_INACTIVE);
        }

        if (!user.isVerified()) {
            throw new BusinessException(ErrorCode.ACCOUNT_NOT_VERIFIED);
        }

        // Validate Portal Access Constraints (Akatsuki v0.7 Portal Segregation)
        if (StringUtils.hasText(req.getPortal())) {
            String portal = req.getPortal().toUpperCase().trim();
            if ("SELLER".equals(portal) && !user.getRoles().contains(Role.SELLER)) {
                recordAudit(user.getId(), normalizedEmail, "PORTAL_ACCESS_DENIED", request, "Buyer attempted to access Seller Portal");
                throw new BusinessException(ErrorCode.ACCESS_DENIED, "Tài khoản Người mua (Buyer) không có quyền truy cập Cổng Người bán. Vui lòng đăng nhập tại Cổng Người mua (/login/buyer).");
            }
            if ("BUYER".equals(portal) && user.getRoles().contains(Role.SELLER) && !user.getRoles().contains(Role.BUYER)) {
                recordAudit(user.getId(), normalizedEmail, "PORTAL_ACCESS_DENIED", request, "Seller attempted to access Buyer Portal");
                throw new BusinessException(ErrorCode.ACCESS_DENIED, "Tài khoản Người bán (Seller) không có quyền truy cập Cổng Người mua. Vui lòng đăng nhập tại Cổng Người bán (/login/seller).");
            }
            if ("INTERNAL".equals(portal) && !user.getRoles().contains(Role.STAFF) && !user.getRoles().contains(Role.ADMIN)) {
                recordAudit(user.getId(), normalizedEmail, "INTERNAL_PORTAL_DENIED", request, "Commercial user attempted to access Internal Portal");
                throw new BusinessException(ErrorCode.ACCESS_DENIED, "Tài khoản thương mại không có quyền truy cập Cổng Điều hành Nội bộ. Vui lòng sử dụng Cổng Khách hàng phù hợp.");
            }
        }

        String accessToken = tokenProvider.generateAccessToken(user);
        String rawRefreshToken = tokenProvider.generateRawRefreshToken();
        String tokenHash = tokenProvider.hashToken(rawRefreshToken);
        String familyId = UUID.randomUUID().toString();
        Instant expiresAt = Instant.now().plusSeconds(tokenProvider.getRefreshTokenExpirationSeconds());

        String clientIp = extractClientIp(request);
        String userAgent = request.getHeader(HttpHeaders.USER_AGENT);

        RefreshTokenSession session = new RefreshTokenSession(
                UUID.randomUUID().toString(),
                user.getId(),
                tokenHash,
                familyId,
                userAgent,
                clientIp,
                expiresAt
        );
        sessionRepository.save(session);

        setRefreshTokenCookie(response, rawRefreshToken, tokenProvider.getRefreshTokenExpirationSeconds());
        recordAudit(user.getId(), normalizedEmail, "LOGIN_SUCCESS", request, "Session family " + familyId);

        AuthResponse authResponse = new AuthResponse(
                accessToken,
                tokenProvider.getAccessTokenExpirationSeconds(),
                new UserProfileDTO(user)
        );
        return ApiResponse.ok("Đăng nhập thành công", authResponse);
    }

    @Override
    @Transactional(noRollbackFor = BusinessException.class)
    public ApiResponse<AuthResponse> refresh(HttpServletRequest request, HttpServletResponse response) {
        String rawRefreshToken = extractRefreshTokenFromCookie(request);
        if (!StringUtils.hasText(rawRefreshToken)) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "Không tìm thấy refresh token trong cookie.");
        }
        return rotateSession(rawRefreshToken, request, response);
    }

    @Override
    @Transactional(noRollbackFor = BusinessException.class)
    public ApiResponse<AuthResponse> restoreSession(HttpServletRequest request, HttpServletResponse response) {
        String rawRefreshToken = extractRefreshTokenFromCookie(request);
        return StringUtils.hasText(rawRefreshToken)
                ? rotateSession(rawRefreshToken, request, response)
                : ApiResponse.okMsg("Chưa đăng nhập.");
    }

    private ApiResponse<AuthResponse> rotateSession(String rawRefreshToken, HttpServletRequest request, HttpServletResponse response) {
        String tokenHash = tokenProvider.hashToken(rawRefreshToken);
        RefreshTokenSession session = sessionRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED, "Refresh token không hợp lệ hoặc đã bị xóa."));

        Instant now = Instant.now();

        // Check Refresh Token Reuse (Breach Detection)
        if (session.isRevoked()) {
            log.warn("DETECTED REFRESH TOKEN REUSE! Family ID: {}, User ID: {}", session.getFamilyId(), session.getUserId());
            sessionRepository.revokeAllByFamilyId(session.getFamilyId(), now);
            clearRefreshTokenCookie(response);
            recordAudit(session.getUserId(), "UNKNOWN", "TOKEN_REUSE_DETECTED", request, "Compromised family " + session.getFamilyId());
            throw new BusinessException(ErrorCode.TOKEN_REUSE_DETECTED);
        }

        if (now.isAfter(session.getExpiresAt())) {
            session.setRevoked(true);
            session.setRevokedAt(now);
            sessionRepository.save(session);
            clearRefreshTokenCookie(response);
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        }

        User user = userRepository.findById(session.getUserId())
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED, "Người dùng không tồn tại."));

        if (!user.isActive()) {
            session.setRevoked(true);
            session.setRevokedAt(now);
            sessionRepository.save(session);
            clearRefreshTokenCookie(response);
            throw new BusinessException(ErrorCode.ACCOUNT_INACTIVE);
        }

        // ROTATE TOKEN: Invalidate old token and create child token in same family
        session.setRevoked(true);
        session.setRevokedAt(now);
        sessionRepository.save(session);

        String newRawRefreshToken = tokenProvider.generateRawRefreshToken();
        String newTokenHash = tokenProvider.hashToken(newRawRefreshToken);
        Instant newExpiresAt = now.plusSeconds(tokenProvider.getRefreshTokenExpirationSeconds());

        RefreshTokenSession newSession = new RefreshTokenSession(
                UUID.randomUUID().toString(),
                user.getId(),
                newTokenHash,
                session.getFamilyId(), // Same family
                request.getHeader(HttpHeaders.USER_AGENT),
                extractClientIp(request),
                newExpiresAt
        );
        sessionRepository.save(newSession);

        String newAccessToken = tokenProvider.generateAccessToken(user);
        setRefreshTokenCookie(response, newRawRefreshToken, tokenProvider.getRefreshTokenExpirationSeconds());
        recordAudit(user.getId(), user.getEmail(), "TOKEN_REFRESH_SUCCESS", request, "Rotated token in family " + session.getFamilyId());

        AuthResponse authResponse = new AuthResponse(
                newAccessToken,
                tokenProvider.getAccessTokenExpirationSeconds(),
                new UserProfileDTO(user)
        );
        return ApiResponse.ok("Làm mới phiên thành công", authResponse);
    }

    @Override
    @Transactional
    public ApiResponse<String> logout(HttpServletRequest request, HttpServletResponse response) {
        String rawRefreshToken = extractRefreshTokenFromCookie(request);
        if (StringUtils.hasText(rawRefreshToken)) {
            String tokenHash = tokenProvider.hashToken(rawRefreshToken);
            sessionRepository.findByTokenHash(tokenHash).ifPresent(session -> {
                session.setRevoked(true);
                session.setRevokedAt(Instant.now());
                sessionRepository.save(session);
                recordAudit(session.getUserId(), "UNKNOWN", "LOGOUT", request, "Session revoked on logout");
            });
        }

        clearRefreshTokenCookie(response);
        return ApiResponse.ok("Đăng xuất thành công.");
    }

    private String generateSecureNumericOtp() {
        int code = 100000 + secureRandom.nextInt(900000);
        return String.valueOf(code);
    }

    private String normalizeEmail(String email) {
        return email != null ? email.trim().toLowerCase() : "";
    }

    private void setRefreshTokenCookie(HttpServletResponse response, String refreshToken, long maxAgeSeconds) {
        ResponseCookie cookie = ResponseCookie.from(cookieName, refreshToken)
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/api/v1/auth")
                .maxAge(maxAgeSeconds)
                .sameSite(cookieSameSite)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshTokenCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(cookieName, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/api/v1/auth")
                .maxAge(0)
                .sameSite(cookieSameSite)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private String extractRefreshTokenFromCookie(HttpServletRequest request) {
        if (request.getCookies() == null) return null;
        for (Cookie c : request.getCookies()) {
            if (cookieName.equals(c.getName())) {
                return c.getValue();
            }
        }
        return null;
    }

    private String extractClientIp(HttpServletRequest request) {
        // SEC-XFF-01: Do not blindly trust client-supplied X-Forwarded-For headers.
        // Client IP is resolved consistently from HttpServletRequest#getRemoteAddr(), which
        // only incorporates forwarded headers when Tomcat RemoteIpValve is explicitly configured
        // with a trusted ingress proxy CIDR.
        String remoteAddr = request != null ? request.getRemoteAddr() : null;
        return StringUtils.hasText(remoteAddr) ? remoteAddr.trim() : "unknown";
    }

    private void recordAudit(String userId, String email, String eventType, HttpServletRequest request, String details) {
        try {
            AuthAuditEvent event = new AuthAuditEvent(
                    userId,
                    email,
                    eventType,
                    extractClientIp(request),
                    request.getHeader(HttpHeaders.USER_AGENT),
                    details
            );
            auditEventRepository.save(event);
        } catch (Exception e) {
            log.error("Failed to record auth audit event {}: {}", eventType, e.getMessage());
        }
    }
}
