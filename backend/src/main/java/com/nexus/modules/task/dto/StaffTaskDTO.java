package com.nexus.modules.task.dto;

import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.domain.StaffTask;
import com.nexus.modules.task.domain.StaffTaskStatus;
import com.nexus.modules.task.domain.StaffTaskType;

import java.time.Instant;

public class StaffTaskDTO {

    private String id;
    private StaffTaskType taskType;
    private String resourceId;
    private StaffGroup permissionGroup;
    private String requiredPermission;
    private String assignedTo;
    private StaffTaskStatus status;
    private Instant claimedAt;
    private Instant leaseExpiresAt;
    private int leaseDurationMinutes;
    private int priority;
    private String resolutionNote;
    private String resolutionAction;
    private Instant createdAt;

    public StaffTaskDTO() {}

    public static StaffTaskDTO fromEntity(StaffTask task) {
        StaffTaskDTO dto = new StaffTaskDTO();
        dto.setId(task.getId());
        dto.setTaskType(task.getTaskType());
        dto.setResourceId(task.getResourceId());
        dto.setPermissionGroup(task.getPermissionGroup());
        dto.setRequiredPermission(task.getRequiredPermission());
        dto.setAssignedTo(task.getAssignedTo());
        dto.setStatus(task.getStatus());
        dto.setClaimedAt(task.getClaimedAt());
        dto.setLeaseExpiresAt(task.getLeaseExpiresAt());
        dto.setLeaseDurationMinutes(task.getLeaseDurationMinutes());
        dto.setPriority(task.getPriority());
        dto.setResolutionNote(task.getResolutionNote());
        dto.setResolutionAction(task.getResolutionAction());
        dto.setCreatedAt(task.getCreatedAt());
        return dto;
    }

    // Getters and Setters

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public StaffTaskType getTaskType() {
        return taskType;
    }

    public void setTaskType(StaffTaskType taskType) {
        this.taskType = taskType;
    }

    public String getResourceId() {
        return resourceId;
    }

    public void setResourceId(String resourceId) {
        this.resourceId = resourceId;
    }

    public StaffGroup getPermissionGroup() {
        return permissionGroup;
    }

    public void setPermissionGroup(StaffGroup permissionGroup) {
        this.permissionGroup = permissionGroup;
    }

    public String getRequiredPermission() {
        return requiredPermission;
    }

    public void setRequiredPermission(String requiredPermission) {
        this.requiredPermission = requiredPermission;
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

    public int getLeaseDurationMinutes() {
        return leaseDurationMinutes;
    }

    public void setLeaseDurationMinutes(int leaseDurationMinutes) {
        this.leaseDurationMinutes = leaseDurationMinutes;
    }

    public int getPriority() {
        return priority;
    }

    public void setPriority(int priority) {
        this.priority = priority;
    }

    public String getResolutionNote() {
        return resolutionNote;
    }

    public void setResolutionNote(String resolutionNote) {
        this.resolutionNote = resolutionNote;
    }

    public String getResolutionAction() {
        return resolutionAction;
    }

    public void setResolutionAction(String resolutionAction) {
        this.resolutionAction = resolutionAction;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
