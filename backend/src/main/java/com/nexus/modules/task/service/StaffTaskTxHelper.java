package com.nexus.modules.task.service;

import com.nexus.modules.task.domain.StaffTaskAction;
import com.nexus.modules.task.domain.StaffTaskStatus;
import com.nexus.modules.task.domain.TaskAssignmentHistory;
import com.nexus.modules.task.repository.StaffTaskRepository;
import com.nexus.modules.task.repository.TaskAssignmentHistoryRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
public class StaffTaskTxHelper {

    private final StaffTaskRepository taskRepository;
    private final TaskAssignmentHistoryRepository historyRepository;

    public StaffTaskTxHelper(StaffTaskRepository taskRepository, TaskAssignmentHistoryRepository historyRepository) {
        this.taskRepository = taskRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordExpiredTask(String taskId, String staffUserId) {
        taskRepository.findById(taskId).ifPresent(task -> {
            task.setStatus(StaffTaskStatus.EXPIRED);
            taskRepository.save(task);

            TaskAssignmentHistory expiredHistory = new TaskAssignmentHistory(
                    task.getId(),
                    StaffTaskAction.EXPIRED,
                    staffUserId,
                    null,
                    "Quyền xử lý hết hạn tự động khi submit quyết định quá thời hạn lease"
            );
            historyRepository.save(expiredHistory);
        });
    }
}
