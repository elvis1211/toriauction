package com.nexus.modules.task.repository;

import com.nexus.modules.task.domain.TaskAssignmentHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TaskAssignmentHistoryRepository extends JpaRepository<TaskAssignmentHistory, String> {

    List<TaskAssignmentHistory> findByTaskIdOrderByCreatedAtDesc(String taskId);
}
