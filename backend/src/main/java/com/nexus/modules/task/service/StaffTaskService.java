package com.nexus.modules.task.service;

import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.domain.StaffTaskType;
import com.nexus.modules.task.dto.StaffGroupStatsDTO;
import com.nexus.modules.task.dto.StaffTaskDTO;
import com.nexus.modules.task.dto.TaskClaimResponseDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface StaffTaskService {

    StaffTaskDTO createTask(StaffTaskType taskType, String resourceId, StaffGroup permissionGroup, String requiredPermission, int priority);

    TaskClaimResponseDTO claimTask(String taskId, String staffUserId);

    void releaseTask(String taskId, String staffUserId, String reason);

    StaffTaskDTO completeTask(String taskId, String staffUserId, String action, String note);

    void reassignTask(String taskId, String coordinatorId, String targetUserId, String reason);

    Page<StaffTaskDTO> getQueueTasks(StaffGroup group, Pageable pageable);

    List<StaffTaskDTO> getMyActiveTasks(String staffUserId);

    List<StaffTaskDTO> getGroupAllTasks(StaffGroup group, String staffUserId, boolean isAdmin);

    StaffGroupStatsDTO getGroupStats(StaffGroup group, String staffUserId, boolean isAdmin);
}
