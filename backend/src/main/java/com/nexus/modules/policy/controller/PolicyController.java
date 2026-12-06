package com.nexus.modules.policy.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.policy.dto.PolicyAcceptRequest;
import com.nexus.modules.policy.dto.PolicyDocumentDTO;
import com.nexus.modules.policy.dto.UserPolicyAcceptanceDTO;
import com.nexus.modules.policy.service.PolicyService;
import com.nexus.security.SecurityUserPrincipal;
import com.nexus.modules.policy.service.PolicyVisibility;
import com.nexus.modules.user.domain.Role;
import java.util.Set;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/policies")
@Tag(name = "Platform Policies & Terms", description = "Các điều khoản sử dụng, quy chế đấu giá và quản lý chấp thuận phiên bản chính sách")
public class PolicyController {

    private final PolicyService policyService;

    private final PolicyVisibility visibility;

    public PolicyController(PolicyService policyService, PolicyVisibility visibility) {
        this.visibility = visibility;
        this.policyService = policyService;
    }

    @GetMapping
    @Operation(summary = "Xem toàn bộ 12 chính sách nền tảng đã công bố")
    public ResponseEntity<ApiResponse<List<PolicyDocumentDTO>>> getAllPolicies(@AuthenticationPrincipal SecurityUserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(policyService.getAllPolicies().stream()
                .filter(policy -> canRead(policy.getPolicyCode(), principal)).toList()));
    }

    @GetMapping("/{code}")
    @Operation(summary = "Xem chi tiết một chính sách và nội dung phiên bản mới nhất")
    public ResponseEntity<ApiResponse<PolicyDocumentDTO>> getPolicyByCode(@PathVariable String code,
                                                                          @AuthenticationPrincipal SecurityUserPrincipal principal) {
        if (!canRead(code, principal)) throw new BusinessException(ErrorCode.ACCESS_DENIED, "Tài liệu này không thuộc phạm vi của tài khoản.");
        return ResponseEntity.ok(ApiResponse.ok(policyService.getPolicyByCode(code)));
    }

    @GetMapping("/registration")
    public ApiResponse<List<PolicyDocumentDTO>> registration(@RequestParam Role role) {
        if (role != Role.BUYER && role != Role.SELLER) throw new BusinessException(ErrorCode.BAD_REQUEST);
        return ApiResponse.ok(PolicyVisibility.registrationCodes(role).stream().map(policyService::getPolicyByCode).toList());
    }

    private boolean canRead(String code, SecurityUserPrincipal principal) {
        return visibility.canRead(code, principal == null ? null : principal.getId(), principal == null ? Set.of() : principal.getRoles());
    }

    @PostMapping("/accept")
    @Operation(summary = "Ghi nhận chấp thuận một phiên bản chính sách của người dùng")
    public ResponseEntity<ApiResponse<UserPolicyAcceptanceDTO>> acceptPolicy(
            @Valid @RequestBody PolicyAcceptRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal,
            HttpServletRequest request
    ) {
        if (principal == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "Yêu cầu đăng nhập để ghi nhận chấp thuận chính sách.");
        }
        if (!canRead(req.getPolicyCode(), principal)) throw new BusinessException(ErrorCode.ACCESS_DENIED);
        String ip = request.getRemoteAddr();
        String userAgent = request.getHeader("User-Agent");
        UserPolicyAcceptanceDTO dto = policyService.acceptPolicy(principal.getId(), req, ip, userAgent);
        return ResponseEntity.ok(ApiResponse.ok("Ghi nhận chấp thuận chính sách thành công", dto));
    }

    @GetMapping("/me/acceptances")
    @Operation(summary = "Xem lịch sử các điều khoản và phiên bản mà tài khoản hiện tại đã chấp thuận")
    public ResponseEntity<ApiResponse<List<UserPolicyAcceptanceDTO>>> getMyAcceptances(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        if (principal == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "Yêu cầu đăng nhập.");
        }
        return ResponseEntity.ok(ApiResponse.ok(policyService.getUserAcceptances(principal.getId())));
    }
}
