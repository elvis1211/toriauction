package com.nexus.modules.policy.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.policy.service.PolicyPublicationService;
import com.nexus.modules.policy.service.PolicyPublicationService.Action;
import com.nexus.modules.policy.service.PolicyPublicationService.Version;
import com.nexus.security.SecurityUserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/policies/{code}/versions")
@PreAuthorize("hasRole('ADMIN')")
public class AdminPolicyController {
    private final PolicyPublicationService publication;

    public AdminPolicyController(PolicyPublicationService publication) {
        this.publication = publication;
    }

    public record Draft(@NotBlank @Pattern(regexp = "[A-Za-z0-9][A-Za-z0-9._-]{0,19}") String tag,
                        @NotBlank @Size(max = 100000) String content) {}
    public record Transition(@NotNull Action action, @Size(max = 2000) String notes) {}

    @GetMapping
    public ApiResponse<List<Version>> list(@PathVariable String code) {
        return ApiResponse.ok("Danh sách phiên bản", publication.list(code));
    }

    @PostMapping
    public ApiResponse<Version> save(@PathVariable String code, @Valid @RequestBody Draft draft,
                                     @AuthenticationPrincipal SecurityUserPrincipal principal) {
        return ApiResponse.ok("Đã lưu bản nháp", publication.saveDraft(principal.getId(), code, draft.tag(), draft.content()));
    }

    @PostMapping("/{tag}/transition")
    public ApiResponse<Version> transition(@PathVariable String code, @PathVariable String tag,
                                           @Valid @RequestBody Transition transition,
                                           @AuthenticationPrincipal SecurityUserPrincipal principal) {
        return ApiResponse.ok("Đã cập nhật phiên bản",
                publication.transition(principal.getId(), code, tag, transition.action(), transition.notes()));
    }
}
