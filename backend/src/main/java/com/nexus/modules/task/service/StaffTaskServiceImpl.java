package com.nexus.modules.task.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.task.domain.*;
import com.nexus.modules.task.dto.StaffGroupStatsDTO;
import com.nexus.modules.task.dto.StaffTaskDTO;
import com.nexus.modules.task.dto.TaskClaimResponseDTO;
import com.nexus.modules.task.repository.StaffGroupMembershipRepository;
import com.nexus.modules.task.repository.StaffTaskRepository;
import com.nexus.modules.task.repository.TaskAssignmentHistoryRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class StaffTaskServiceImpl implements StaffTaskService {

    private static final Logger log = LoggerFactory.getLogger(StaffTaskServiceImpl.class);

    private final StaffTaskRepository taskRepository;
    private final TaskAssignmentHistoryRepository historyRepository;
    private final StaffGroupMembershipRepository membershipRepository;
    private final com.nexus.modules.user.repository.UserActionPermissionRepository actionPermissionRepository;
    private final StaffTaskTxHelper txHelper;

    @Value("${nexus.task.max-concurrent-tasks:1}")
    private int maxConcurrentTasks;

    @Value("${nexus.task.enforce-concurrent-limit:true}")
    private boolean enforceConcurrentLimit;

    public StaffTaskServiceImpl(StaffTaskRepository taskRepository,
                                TaskAssignmentHistoryRepository historyRepository,
                                StaffGroupMembershipRepository membershipRepository,
                                com.nexus.modules.user.repository.UserActionPermissionRepository actionPermissionRepository,
                                StaffTaskTxHelper txHelper) {
        this.taskRepository = taskRepository;
        this.historyRepository = historyRepository;
        this.membershipRepository = membershipRepository;
        this.actionPermissionRepository = actionPermissionRepository;
        this.txHelper = txHelper;
    }

    @Override
    @Transactional
    public StaffTaskDTO createTask(StaffTaskType taskType, String resourceId, StaffGroup permissionGroup, String requiredPermission, int priority) {
        StaffTask task = new StaffTask(taskType, resourceId, permissionGroup, requiredPermission, priority);
        task = taskRepository.save(task);

        TaskAssignmentHistory history = new TaskAssignmentHistory(
                task.getId(),
                StaffTaskAction.CREATED,
                null,
                null,
                "Khởi tạo nhiệm vụ mới vào hàng đợi nhóm " + permissionGroup
        );
        historyRepository.save(history);

        log.info("Created staff task {} of type {} for resource {}", task.getId(), taskType, resourceId);
        return StaffTaskDTO.fromEntity(task);
    }

    @Override
    @Transactional
    public TaskClaimResponseDTO claimTask(String taskId, String staffUserId) {
        // Sử dụng Khóa bi quan (Pessimistic Write Lock) để triệt tiêu hoàn toàn Race Condition khi nhiều nhân viên cùng bấm nhận
        StaffTask task = taskRepository.findByIdForUpdate(taskId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy nhiệm vụ với ID: " + taskId));

        // 1. Kiểm tra nhóm chuyên môn của Staff
        boolean hasMembership = membershipRepository.existsByUserIdAndGroupCode(staffUserId, task.getPermissionGroup());
        if (!hasMembership) {
            log.warn("Staff {} attempted to claim task {} without membership in group {}", staffUserId, taskId, task.getPermissionGroup());
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Nhân viên không thuộc nhóm chuyên môn " + task.getPermissionGroup() + " để tiếp nhận nhiệm vụ này.");
        }

        // 1.1 Kiểm tra Action Permission cụ thể (nếu có yêu cầu quyền cụ thể, xác minh không bị thu hồi)
        if (task.getRequiredPermission() != null) {
            var explicit = actionPermissionRepository.findByUserIdAndPermissionCode(staffUserId, task.getRequiredPermission());
            if (explicit.isPresent() && explicit.get().isRevoked()) {
                log.warn("Staff {} attempted to claim task {} with revoked permission {}", staffUserId, taskId, task.getRequiredPermission());
                throw new BusinessException(ErrorCode.ACCESS_DENIED, "Quyền thực thi " + task.getRequiredPermission() + " của bạn đã bị thu hồi.");
            }
        }

        // 2. Kiểm tra giới hạn số lượng task đang giữ (V06-TASK-02 [ĐỀ XUẤT] max = 1, có thể bật/tắt linh hoạt qua config)
        long currentActiveTasks = taskRepository.countByAssignedToAndStatus(staffUserId, StaffTaskStatus.IN_PROGRESS);
        if (enforceConcurrentLimit && currentActiveTasks >= maxConcurrentTasks) {
            log.warn("Staff {} exceeded concurrent task limit ({}/{})", staffUserId, currentActiveTasks, maxConcurrentTasks);
            throw new BusinessException(ErrorCode.CONCURRENT_TASK_LIMIT_EXCEEDED, "Bạn đang có " + currentActiveTasks + " nhiệm vụ đang xử lý. Vui lòng hoàn tất hoặc trả nhiệm vụ trước khi nhận thêm.");
        }

        // 3. Kiểm tra trạng thái task (Chống Double Claim)
        if (task.getStatus() == StaffTaskStatus.IN_PROGRESS && !task.isLeaseExpired()) {
            if (staffUserId.equals(task.getAssignedTo())) {
                // Tái khẳng định quyền của chính mình
                return new TaskClaimResponseDTO(task.getId(), staffUserId, task.getStatus(), task.getClaimedAt(), task.getLeaseExpiresAt(), "Bạn đang giữ quyền xử lý nhiệm vụ này.");
            }
            log.warn("Task {} is already claimed by {} and lease is active", taskId, task.getAssignedTo());
            throw new BusinessException(ErrorCode.TASK_ALREADY_CLAIMED, "Nhiệm vụ này đã được tiếp nhận bởi nhân viên khác.");
        }

        if (task.getStatus() == StaffTaskStatus.COMPLETED) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Nhiệm vụ này đã hoàn tất, không thể nhận lại.");
        }

        // 4. Nhận task & thiết lập Lease 2 giờ (V06-TASK-01)
        Instant now = Instant.now();
        Instant leaseExpires = now.plus(Duration.ofMinutes(task.getLeaseDurationMinutes()));

        String previousAssignee = task.getAssignedTo();
        task.setAssignedTo(staffUserId);
        task.setStatus(StaffTaskStatus.IN_PROGRESS);
        task.setClaimedAt(now);
        task.setLeaseExpiresAt(leaseExpires);

        taskRepository.save(task);

        TaskAssignmentHistory history = new TaskAssignmentHistory(
                task.getId(),
                StaffTaskAction.CLAIMED,
                previousAssignee,
                staffUserId,
                "Nhân viên tiếp nhận nhiệm vụ từ hàng đợi chung với thời hạn 120 phút"
        );
        historyRepository.save(history);

        log.info("Staff {} successfully claimed task {}", staffUserId, taskId);
        return new TaskClaimResponseDTO(
                task.getId(),
                staffUserId,
                task.getStatus(),
                now,
                leaseExpires,
                "Tiếp nhận nhiệm vụ thành công. Thời hạn xử lý: 120 phút."
        );
    }

    @Override
    @Transactional
    public void releaseTask(String taskId, String staffUserId, String reason) {
        StaffTask task = taskRepository.findById(taskId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy nhiệm vụ"));

        if (!staffUserId.equals(task.getAssignedTo())) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân viên đang phụ trách mới có quyền trả lại nhiệm vụ này.");
        }

        task.setAssignedTo(null);
        task.setStatus(StaffTaskStatus.RELEASED);
        task.setClaimedAt(null);
        task.setLeaseExpiresAt(null);

        taskRepository.save(task);

        TaskAssignmentHistory history = new TaskAssignmentHistory(
                task.getId(),
                StaffTaskAction.RELEASED,
                staffUserId,
                null,
                reason != null ? reason : "Nhân viên chủ động trả lại nhiệm vụ về hàng đợi"
        );
        historyRepository.save(history);

        log.info("Staff {} released task {}: {}", staffUserId, taskId, reason);
    }

    @Override
    @Transactional(noRollbackFor = BusinessException.class)
    public StaffTaskDTO completeTask(String taskId, String staffUserId, String action, String note) {
        StaffTask task = taskRepository.findById(taskId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy nhiệm vụ"));

        if (!staffUserId.equals(task.getAssignedTo())) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không phải người phụ trách nhiệm vụ này.");
        }

        // Kiểm tra Lease Timeout: Chặn submit khi lease đã hết hạn
        if (task.isLeaseExpired()) {
            log.warn("Staff {} attempted to complete task {} after lease expiration at {}", staffUserId, taskId, task.getLeaseExpiresAt());
            // Sử dụng REQUIRES_NEW để đảm bảo trạng thái EXPIRED và lịch sử luôn được commit độc lập
            txHelper.recordExpiredTask(taskId, staffUserId);

            throw new BusinessException(ErrorCode.TASK_LEASE_EXPIRED, "Thời hạn giữ quyền xử lý nhiệm vụ (120 phút) đã hết hạn. Vui lòng nhận lại nhiệm vụ từ hàng đợi.");
        }

        task.setStatus(StaffTaskStatus.COMPLETED);
        task.setResolutionAction(action);
        task.setResolutionNote(note);

        task = taskRepository.save(task);

        TaskAssignmentHistory history = new TaskAssignmentHistory(
                task.getId(),
                StaffTaskAction.COMPLETED,
                staffUserId,
                null,
                "Hoàn tất xử lý nhiệm vụ với quyết định: " + action + ". Ghi chú: " + note
        );
        historyRepository.save(history);

        log.info("Staff {} completed task {} with action {}", staffUserId, taskId, action);
        return StaffTaskDTO.fromEntity(task);
    }

    @Override
    @Transactional
    public void reassignTask(String taskId, String coordinatorId, String targetUserId, String reason) {
        StaffTask task = taskRepository.findById(taskId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy nhiệm vụ"));

        String oldAssignee = task.getAssignedTo();
        Instant now = Instant.now();
        task.setAssignedTo(targetUserId);
        task.setStatus(StaffTaskStatus.REASSIGNED);
        task.setClaimedAt(now);
        task.setLeaseExpiresAt(now.plus(Duration.ofMinutes(task.getLeaseDurationMinutes())));

        taskRepository.save(task);

        TaskAssignmentHistory history = new TaskAssignmentHistory(
                task.getId(),
                StaffTaskAction.REASSIGNED,
                oldAssignee,
                targetUserId,
                "Điều phối viên (" + coordinatorId + ") chuyển giao: " + reason
        );
        historyRepository.save(history);

        log.info("Coordinator {} reassigned task {} from {} to {}", coordinatorId, taskId, oldAssignee, targetUserId);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<StaffTaskDTO> getQueueTasks(StaffGroup group, Pageable pageable) {
        return taskRepository.findByPermissionGroupAndStatusOrderByPriorityDescCreatedAtAsc(
                group,
                StaffTaskStatus.PENDING,
                pageable
        ).map(StaffTaskDTO::fromEntity);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StaffTaskDTO> getMyActiveTasks(String staffUserId) {
        return taskRepository.findByAssignedToAndStatus(staffUserId, StaffTaskStatus.IN_PROGRESS)
                .stream()
                .map(StaffTaskDTO::fromEntity)
                .collect(Collectors.toList());
    }

    private void assertGroupAccess(StaffGroup group, String staffUserId, boolean isAdmin) {
        if (!isAdmin && !membershipRepository.existsByUserIdAndGroupCode(staffUserId, group)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không thuộc nhóm chuyên môn " + group + " để xem hàng đợi và thống kê này.");
        }
    }

    private void reclaimExpiredTasksInternal() {
        List<StaffTask> expired = taskRepository.findExpiredTasks(Instant.now());
        for (StaffTask t : expired) {
            String prev = t.getAssignedTo();
            t.setStatus(StaffTaskStatus.EXPIRED);
            t.setAssignedTo(null);
            taskRepository.save(t);
            historyRepository.save(new TaskAssignmentHistory(
                    t.getId(),
                    StaffTaskAction.EXPIRED,
                    prev,
                    null,
                    "Tự động thu hồi quyền xử lý do hết hạn lease 120 phút"
            ));
        }
    }

    @Override
    @Transactional
    public List<StaffTaskDTO> getGroupAllTasks(StaffGroup group, String staffUserId, boolean isAdmin) {
        assertGroupAccess(group, staffUserId, isAdmin);
        reclaimExpiredTasksInternal();
        return taskRepository.findByPermissionGroupOrderByPriorityDescCreatedAtDesc(group)
                .stream()
                .map(StaffTaskDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public StaffGroupStatsDTO getGroupStats(StaffGroup group, String staffUserId, boolean isAdmin) {
        assertGroupAccess(group, staffUserId, isAdmin);
        reclaimExpiredTasksInternal();
        List<StaffTask> tasks = taskRepository.findByPermissionGroupOrderByPriorityDescCreatedAtDesc(group);
        Instant now = Instant.now();
        Instant slaCutoff = now.minus(Duration.ofHours(24));

        StaffGroupStatsDTO stats = new StaffGroupStatsDTO();
        stats.setGroup(group.name());
        stats.setTotalCount(tasks.size());
        stats.setUnclaimedCount(tasks.stream()
                .filter(t -> t.getStatus() == StaffTaskStatus.PENDING
                        || t.getStatus() == StaffTaskStatus.RELEASED
                        || t.getStatus() == StaffTaskStatus.EXPIRED)
                .count());
        stats.setInProgressCount(tasks.stream()
                .filter(t -> t.getStatus() == StaffTaskStatus.IN_PROGRESS && !t.isLeaseExpired())
                .count());
        stats.setMyActiveCount(tasks.stream()
                .filter(t -> t.getStatus() == StaffTaskStatus.IN_PROGRESS && staffUserId.equals(t.getAssignedTo()))
                .count());
        stats.setCompletedCount(tasks.stream()
                .filter(t -> t.getStatus() == StaffTaskStatus.COMPLETED)
                .count());
        stats.setReleasedOrReassignedCount(tasks.stream()
                .filter(t -> t.getStatus() == StaffTaskStatus.RELEASED || t.getStatus() == StaffTaskStatus.REASSIGNED)
                .count());
        stats.setOverdueOrExpiredCount(tasks.stream()
                .filter(t -> t.getStatus() == StaffTaskStatus.EXPIRED
                        || (t.getStatus() != StaffTaskStatus.COMPLETED && t.getCreatedAt() != null && t.getCreatedAt().isBefore(slaCutoff)))
                .count());
        return stats;
    }
}
