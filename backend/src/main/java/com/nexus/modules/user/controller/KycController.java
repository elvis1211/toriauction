package com.nexus.modules.user.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.user.domain.IdentityProfile;
import com.nexus.modules.user.dto.IdentityReviewRequest;
import com.nexus.modules.user.dto.IdentitySubmitRequest;
import com.nexus.modules.user.dto.KycProfileSummaryDTO;
import com.nexus.modules.user.service.KycService;
import com.nexus.security.SecurityUserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController
@RequestMapping("/api/v1")
@SecurityRequirement(name = "BearerAuth")
public class KycController {

    private final KycService kycService;

    public KycController(KycService kycService) {
        this.kycService = kycService;
    }

    @GetMapping("/kyc/me")
    @PreAuthorize("isAuthenticated()")
    @Tag(name = "KYC Verification", description = "Kiểm tra trạng thái hồ sơ định danh cá nhân")
    @Operation(summary = "Xem hồ sơ KYC hiện tại", description = "Lấy trạng thái và thông tin hồ sơ định danh CCCD đã nộp")
    public ResponseEntity<ApiResponse<IdentityProfile>> getMyIdentity(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(kycService.getMyIdentity(principal.getId()));
    }

    @PostMapping("/kyc/identity")
    @PreAuthorize("hasRole('SELLER') or hasRole('BUYER')")
    @Tag(name = "KYC Verification", description = "Nộp hồ sơ định danh CCCD để xác thực tài khoản kinh doanh")
    @Operation(summary = "Nộp hồ sơ danh tính KYC (Seller/Buyer)", description = "Người dùng gửi thông tin và ảnh giấy tờ tùy thân để xác thực danh tính")
    public ResponseEntity<ApiResponse<IdentityProfile>> submitIdentity(
            @Valid @RequestBody IdentitySubmitRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(kycService.submitIdentity(principal.getId(), req));
    }

    @GetMapping("/staff/kyc/profiles")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    @Tag(name = "Staff Operations", description = "Tác vụ thẩm định và phê duyệt của nhân viên")
    @Operation(summary = "Danh sách hồ sơ KYC chờ duyệt hoặc toàn bộ (Review Staff/Admin)")
    public ResponseEntity<ApiResponse<List<KycProfileSummaryDTO>>> listKycProfiles(
            @RequestParam(required = false) String status,
            @AuthenticationPrincipal SecurityUserPrincipal staffPrincipal
    ) {
        return ResponseEntity.ok(kycService.listKycProfiles(staffPrincipal.getId(), status));
    }

    @PostMapping("/staff/kyc/review")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    @Tag(name = "Staff Operations", description = "Tác vụ thẩm định và phê duyệt của nhân viên")
    @Operation(summary = "Xét duyệt hồ sơ KYC (Staff/Admin Only)", description = "Nhân viên thẩm định phê duyệt hoặc từ chối hồ sơ kèm lý do")
    public ResponseEntity<ApiResponse<String>> reviewIdentity(
            @Valid @RequestBody IdentityReviewRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal staffPrincipal
    ) {
        return ResponseEntity.ok(kycService.reviewIdentity(staffPrincipal.getId(), req));
    }
}
