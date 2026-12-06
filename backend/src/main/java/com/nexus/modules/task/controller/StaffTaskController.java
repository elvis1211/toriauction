package com.nexus.modules.task.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.task.domain.StaffTaskType;
import com.nexus.modules.task.repository.StaffTaskRepository;
import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.dto.StaffGroupStatsDTO;
import com.nexus.modules.task.dto.StaffTaskDTO;
import com.nexus.modules.task.dto.TaskClaimResponseDTO;
import com.nexus.modules.task.dto.TaskResolveRequestDTO;
import com.nexus.modules.task.service.StaffTaskService;
import com.nexus.modules.user.domain.Role;
import com.nexus.security.SecurityUserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/staff/tasks")
@Tag(name = "Staff Task Queue", description = "Hàng đợi xử lý công việc chung và quản lý Task Lease Torii")
@SecurityRequirement(name = "BearerAuth")
public class StaffTaskController {

    private final StaffTaskService taskService;

    private final StaffTaskRepository taskRepository;

    public StaffTaskController(StaffTaskService taskService, StaffTaskRepository taskRepository) {
        this.taskService = taskService;
        this.taskRepository = taskRepository;
    }

    @GetMapping("/queue")
    @PreAuthorize("hasRole('ADMIN') or (hasRole('STAFF') and @permissionGuard.hasGroup(authentication, #group.name()))")
    @Operation(summary = "Xem hàng đợi nhiệm vụ chung theo nhóm chuyên môn",
            description = "Trả về danh sách các nhiệm vụ đang chờ (PENDING) thuộc nhóm chuyên môn (SUPPORT, REVIEW, AUCTION, OPERATIONS, FINANCE)")
    public ResponseEntity<ApiResponse<Page<StaffTaskDTO>>> getQueueTasks(
            @RequestParam("group") StaffGroup group,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size
    ) {
        Page<StaffTaskDTO> tasks = taskService.getQueueTasks(group, PageRequest.of(page, size));
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách hàng đợi nhiệm vụ thành công", tasks));
    }

    @GetMapping("/group-all")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    @Operation(summary = "Xem toàn bộ danh sách công việc thuộc một nhóm chuyên môn")
    public ResponseEntity<ApiResponse<List<StaffTaskDTO>>> getGroupAllTasks(
            @RequestParam("group") StaffGroup group,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        boolean isAdmin = principal.getRoles().contains(Role.ADMIN);
        List<StaffTaskDTO> tasks = taskService.getGroupAllTasks(group, principal.getId(), isAdmin);
        return ResponseEntity.ok(ApiResponse.ok("Danh sách nhiệm vụ theo nhóm chuyên môn", tasks));
    }

    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    @Operation(summary = "Thống kê công việc thực tế theo nhóm chuyên môn")
    public ResponseEntity<ApiResponse<StaffGroupStatsDTO>> getGroupStats(
            @RequestParam("group") StaffGroup group,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        boolean isAdmin = principal.getRoles().contains(Role.ADMIN);
        StaffGroupStatsDTO stats = taskService.getGroupStats(group, principal.getId(), isAdmin);
        return ResponseEntity.ok(ApiResponse.ok("Thống kê hàng đợi nhóm chuyên môn", stats));
    }

    @GetMapping("/my-active")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    @Operation(summary = "Xem danh sách nhiệm vụ đang nhận của cá nhân",
            description = "Trả về các nhiệm vụ mà nhân viên đang giữ quyền xử lý (IN_PROGRESS)")
    public ResponseEntity<ApiResponse<List<StaffTaskDTO>>> getMyActiveTasks(
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        List<StaffTaskDTO> tasks = taskService.getMyActiveTasks(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách nhiệm vụ đang xử lý thành công", tasks));
    }

    @PostMapping("/{id}/claim")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    @Operation(summary = "Tiếp nhận nhiệm vụ từ hàng đợi (Claim Task)",
            description = "Chống double-claim đồng thời, kiểm tra quyền nhóm chuyên môn và cấp lease xử lý 120 phút")
    public ResponseEntity<ApiResponse<TaskClaimResponseDTO>> claimTask(
            @PathVariable("id") String taskId,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        TaskClaimResponseDTO response = taskService.claimTask(taskId, principal.getId());
        return ResponseEntity.ok(ApiResponse.ok(response.getMessage(), response));
    }

    @PostMapping("/{id}/release")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    @Operation(summary = "Trả lại nhiệm vụ về hàng đợi (Release Task)",
            description = "Hủy nhận nhiệm vụ, đưa task về trạng thái RELEASED để nhân viên khác tiếp nhận")
    public ResponseEntity<ApiResponse<String>> releaseTask(
            @PathVariable("id") String taskId,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        String reason = body != null ? body.get("reason") : "Nhân viên chủ động trả lại";
        taskService.releaseTask(taskId, principal.getId(), reason);
        return ResponseEntity.ok(ApiResponse.ok("Trả lại nhiệm vụ về hàng đợi thành công", "Thao tác thành công"));
    }

    @PostMapping("/{id}/resolve")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    @Operation(summary = "Hoàn tất xử lý nhiệm vụ (Resolve Task)",
            description = "Ghi nhận quyết định xử lý (Duyệt/Từ chối), kiểm tra thời hạn Lease còn hiệu lực")
    public ResponseEntity<ApiResponse<StaffTaskDTO>> resolveTask(
            @PathVariable("id") String taskId,
            @Valid @RequestBody TaskResolveRequestDTO request,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        if (taskRepository.findById(taskId).filter(task -> switch (task.getTaskType()) {
            case RETURN_REVIEW, SELLER_KYC_REVIEW, ONLINE_APPRAISAL, PREMIUM_APPRAISAL -> true;
            default -> false;
        }).isPresent()) {
            throw new BusinessException(ErrorCode.CONFLICT, "Mở hồ sơ nghiệp vụ để ghi nhận quyết định.");
        }
        StaffTaskDTO result = taskService.completeTask(taskId, principal.getId(), request.getAction(), request.getNote());
        return ResponseEntity.ok(ApiResponse.ok("Hoàn tất xử lý nhiệm vụ thành công", result));
    }

    @PostMapping("/{id}/reassign")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Điều phối chuyển giao nhiệm vụ (Reassign Task - Admin Only)",
            description = "Chuyển giao nhiệm vụ cho nhân viên khác có ghi nhận lịch sử audit")
    public ResponseEntity<ApiResponse<String>> reassignTask(
            @PathVariable("id") String taskId,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        String targetUserId = body.get("targetUserId");
        String reason = body.getOrDefault("reason", "Điều phối quản trị");
        taskService.reassignTask(taskId, principal.getId(), targetUserId, reason);
        return ResponseEntity.ok(ApiResponse.ok("Chuyển giao nhiệm vụ thành công", "Thao tác thành công"));
    }
}
