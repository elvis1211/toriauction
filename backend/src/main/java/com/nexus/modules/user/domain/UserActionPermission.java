package com.nexus.modules.user.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "user_action_permissions", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"user_id", "permission_code"})
})
public class UserActionPermission {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "user_id", length = 36, nullable = false)
    private String userId;

    @Column(name = "permission_code", length = 100, nullable = false)
    private String permissionCode;

    @Column(name = "is_revoked", nullable = false)
    private boolean isRevoked = false;

    @Column(name = "granted_by", length = 36)
    private String grantedBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public UserActionPermission() {}

    public UserActionPermission(String id, String userId, String permissionCode, boolean isRevoked, String grantedBy) {
        this.id = id;
        this.userId = userId;
        this.permissionCode = permissionCode;
        this.isRevoked = isRevoked;
        this.grantedBy = grantedBy;
        this.createdAt = Instant.now();
    }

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

    public String getPermissionCode() {
        return permissionCode;
    }

    public void setPermissionCode(String permissionCode) {
        this.permissionCode = permissionCode;
    }

    public boolean isRevoked() {
        return isRevoked;
    }

    public void setRevoked(boolean revoked) {
        isRevoked = revoked;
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
