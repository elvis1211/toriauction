package com.nexus.modules.task.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/**
 * Thực thể gán tài khoản nhân viên vào nhóm chuyên môn (Staff Group Membership)
 */
@Entity
@Table(name = "staff_group_memberships", uniqueConstraints = {
        @UniqueConstraint(name = "uq_user_group", columnNames = {"user_id", "group_code"})
}, indexes = {
        @Index(name = "idx_sgm_user", columnList = "user_id"),
        @Index(name = "idx_sgm_group", columnList = "group_code")
})
public class StaffGroupMembership {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "user_id", nullable = false, length = 36)
    private String userId;

    @Enumerated(EnumType.STRING)
    @Column(name = "group_code", nullable = false, length = 50)
    private StaffGroup groupCode;

    @Column(name = "granted_by", length = 36)
    private String grantedBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public StaffGroupMembership() {
        this.id = UUID.randomUUID().toString();
    }

    public StaffGroupMembership(String userId, StaffGroup groupCode, String grantedBy) {
        this();
        this.userId = userId;
        this.groupCode = groupCode;
        this.grantedBy = grantedBy;
    }

    // Getters and Setters

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public StaffGroup getGroupCode() {
        return groupCode;
    }

    public void setGroupCode(StaffGroup groupCode) {
        this.groupCode = groupCode;
    }

    public String getGrantedBy() {
        return grantedBy;
    }

    public void setGrantedBy(String grantedBy) {
        this.grantedBy = grantedBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
