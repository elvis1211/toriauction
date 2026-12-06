package com.nexus.modules.task.dto;

import com.nexus.modules.task.domain.StaffTaskStatus;
import java.time.Instant;

public class TaskClaimResponseDTO {

    private String taskId;
    private String assignedTo;
    private StaffTaskStatus status;
    private Instant claimedAt;
    private Instant leaseExpiresAt;
    private String message;

    public TaskClaimResponseDTO() {}

    public TaskClaimResponseDTO(String taskId, String assignedTo, StaffTaskStatus status, Instant claimedAt, Instant leaseExpiresAt, String message) {
        this.taskId = taskId;
        this.assignedTo = assignedTo;
        this.status = status;
        this.claimedAt = claimedAt;
        this.leaseExpiresAt = leaseExpiresAt;
        this.message = message;
    }

    // Getters and Setters

    public String getTaskId() {
        return taskId;
    }

    public void setTaskId(String taskId) {
        this.taskId = taskId;
    }

    public String getAssignedTo() {
        return assignedTo;
    }

    public void setAssignedTo(String assignedTo) {
        this.assignedTo = assignedTo;
    }

    public StaffTaskStatus getStatus() {
        return status;
    }

    public void setStatus(StaffTaskStatus status) {
        this.status = status;
    }

    public Instant getClaimedAt() {
        return claimedAt;
    }

    public void setClaimedAt(Instant claimedAt) {
        this.claimedAt = claimedAt;
    }

    public Instant getLeaseExpiresAt() {
        return leaseExpiresAt;
    }

    public void setLeaseExpiresAt(Instant leaseExpiresAt) {
        this.leaseExpiresAt = leaseExpiresAt;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
