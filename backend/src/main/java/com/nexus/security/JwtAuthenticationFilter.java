package com.nexus.security;

import com.nexus.modules.user.domain.User;
import com.nexus.modules.user.repository.UserRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    private final JwtTokenProvider tokenProvider;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(JwtTokenProvider tokenProvider, UserRepository userRepository) {
        this.tokenProvider = tokenProvider;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        try {
            String token = resolveToken(request);
            if (StringUtils.hasText(token)) {
                Claims claims = tokenProvider.parseAndValidateToken(token);
                String userId = claims.getSubject();
                Date issuedAt = claims.getIssuedAt();

                Optional<User> userOpt = userRepository.findById(userId);
                if (userOpt.isPresent()) {
                    User user = userOpt.get();

                    // Check if account is active
                    if (!user.isActive()) {
                        log.warn("User {} is inactive; rejecting token authentication", userId);
                        filterChain.doFilter(request, response);
                        return;
                    }

                    // Check if sessions were invalidated after this token was issued
                    if (user.getSessionsInvalidatedAt() != null && issuedAt != null) {
                        Instant tokenIssuedInstant = issuedAt.toInstant();
                        if (tokenIssuedInstant.isBefore(user.getSessionsInvalidatedAt())) {
                            log.warn("Token for user {} was issued before session invalidation; rejecting", userId);
                            filterChain.doFilter(request, response);
                            return;
                        }
                    }

                    SecurityUserPrincipal principal = new SecurityUserPrincipal(user);
                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                    SecurityContextHolder.getContext().setAuthentication(authentication);
                }
            }
        } catch (ExpiredJwtException e) {
            log.debug("JWT token is expired: {}", e.getMessage());
            request.setAttribute("jwt_error", "EXPIRED");
        } catch (JwtException e) {
            log.debug("Invalid JWT token: {}", e.getMessage());
            request.setAttribute("jwt_error", "INVALID");
        } catch (Exception e) {
            log.error("Failed to authenticate user via JWT: ", e);
        }

        filterChain.doFilter(request, response);
    }

    private String resolveToken(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}
