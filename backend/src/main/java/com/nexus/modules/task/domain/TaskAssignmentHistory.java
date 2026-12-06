package com.nexus.modules.task.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/**
 * Thực thể lưu vết lịch sử chuyển giao và nhận trả nhiệm vụ (Task Assignment History)
 */
@Entity
@Table(name = "task_assignment_history", indexes = {
        @Index(name = "idx_tah_task", columnList = "task_id, created_at")
})
public class TaskAssignmentHistory {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "task_id", nullable = false, length = 36)
    private String taskId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private StaffTaskAction action;

    @Column(name = "from_user_id", length = 36)
    private String fromUserId;

    @Column(name = "to_user_id", length = 36)
    private String toUserId;

    @Column(columnDefinition = "TEXT")
    private String reason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public TaskAssignmentHistory() {
        this.id = UUID.randomUUID().toString();
    }

    public TaskAssignmentHistory(String taskId, StaffTaskAction action, String fromUserId, String toUserId, String reason) {
        this();
        this.taskId = taskId;
        this.action = action;
        this.fromUserId = fromUserId;
        this.toUserId = toUserId;
        this.reason = reason;
    }

    // Getters and Setters

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTaskId() {
        return taskId;
    }

    public void setTaskId(String taskId) {
        this.taskId = taskId;
    }

    public StaffTaskAction getAction() {
        return action;
    }

    public void setAction(StaffTaskAction action) {
        this.action = action;
    }

    public String getFromUserId() {
        return fromUserId;
    }

    public void setFromUserId(String fromUserId) {
        this.fromUserId = fromUserId;
    }

    public String getToUserId() {
        return toUserId;
    }

    public void setToUserId(String toUserId) {
        this.toUserId = toUserId;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
