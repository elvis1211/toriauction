package com.nexus.modules.task.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/**
 * Thực thể nhiệm vụ trong hàng đợi chung (Shared Task Queue)
 * Hỗ trợ Khóa lạc quan (Optimistic Locking) chống nhận trùng (Double-Claim Prevention)
 */
@Entity
@Table(name = "staff_tasks", indexes = {
        @Index(name = "idx_st_group_status", columnList = "permission_group, status"),
        @Index(name = "idx_st_assignee", columnList = "assigned_to, status"),
        @Index(name = "idx_st_resource", columnList = "resource_id"),
        @Index(name = "idx_st_lease", columnList = "status, lease_expires_at")
})
public class StaffTask {

    @Id
    @Column(length = 36)
    private String id;

    @Enumerated(EnumType.STRING)
    @Column(name = "task_type", nullable = false, length = 50)
    private StaffTaskType taskType;

    @Column(name = "resource_id", nullable = false, length = 36)
    private String resourceId;

    @Enumerated(EnumType.STRING)
    @Column(name = "permission_group", nullable = false, length = 50)
    private StaffGroup permissionGroup;

    @Column(name = "required_permission", length = 100)
    private String requiredPermission;

    @Column(name = "assigned_to", length = 36)
    private String assignedTo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StaffTaskStatus status = StaffTaskStatus.PENDING;

    @Column(name = "claimed_at")
    private Instant claimedAt;

    @Column(name = "lease_expires_at")
    private Instant leaseExpiresAt;

    @Column(name = "lease_duration_minutes", nullable = false)
    private int leaseDurationMinutes = 120; // 2 giờ [CHỐT MỘT PHẦN]

    @Column(nullable = false)
    private int priority = 0;

    @Column(name = "resolution_note", columnDefinition = "TEXT")
    private String resolutionNote;

    @Column(name = "resolution_action", length = 50)
    private String resolutionAction;

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public StaffTask() {
        this.id = UUID.randomUUID().toString();
    }

    public StaffTask(StaffTaskType taskType, String resourceId, StaffGroup permissionGroup, String requiredPermission, int priority) {
        this();
        this.taskType = taskType;
        this.resourceId = resourceId;
        this.permissionGroup = permissionGroup;
        this.requiredPermission = requiredPermission;
        this.priority = priority;
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public boolean isLeaseExpired() {
        return leaseExpiresAt != null && leaseExpiresAt.isBefore(Instant.now());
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

    public Long getVersion() {
        return version;
    }

    public void setVersion(Long version) {
        this.version = version;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
