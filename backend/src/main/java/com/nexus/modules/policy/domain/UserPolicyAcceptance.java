package com.nexus.modules.policy.domain;

import jakarta.persistence.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

@Entity
@Table(name = "user_policy_acceptances")
@EntityListeners(AuditingEntityListener.class)
public class UserPolicyAcceptance {

    @Id
    @Column(length = 36, nullable = false)
    private String id;

    @Column(name = "user_id", length = 36, nullable = false)
    private String userId;

    @Column(name = "policy_version_id", length = 36, nullable = false)
    private String policyVersionId;

    @Column(name = "policy_code", length = 50, nullable = false)
    private String policyCode;

    @Column(name = "version_tag", length = 20, nullable = false)
    private String versionTag;

    @Column(name = "applicable_role", length = 30, nullable = false)
    private String applicableRole;

    @CreatedDate
    @Column(name = "accepted_at", nullable = false, updatable = false)
    private Instant acceptedAt = Instant.now();

    @Column(name = "ip_address", length = 45)
    private String ipAddress;

    @Column(name = "user_agent", columnDefinition = "TEXT")
    private String userAgent;

    @Column(name = "acceptance_context", length = 100, nullable = false)
    private String acceptanceContext;

    public UserPolicyAcceptance() {}

    public UserPolicyAcceptance(String id, String userId, String policyVersionId, String policyCode, String versionTag, String applicableRole, String ipAddress, String userAgent, String acceptanceContext) {
        this.id = id;
        this.userId = userId;
        this.policyVersionId = policyVersionId;
        this.policyCode = policyCode;
        this.versionTag = versionTag;
        this.applicableRole = applicableRole;
        this.ipAddress = ipAddress;
        this.userAgent = userAgent;
        this.acceptanceContext = acceptanceContext;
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

    public String getPolicyVersionId() {
        return policyVersionId;
    }

    public void setPolicyVersionId(String policyVersionId) {
        this.policyVersionId = policyVersionId;
    }

    public String getPolicyCode() {
        return policyCode;
    }

    public void setPolicyCode(String policyCode) {
        this.policyCode = policyCode;
    }

    public String getVersionTag() {
        return versionTag;
    }

    public void setVersionTag(String versionTag) {
        this.versionTag = versionTag;
    }

    public String getApplicableRole() {
        return applicableRole;
    }

    public void setApplicableRole(String applicableRole) {
        this.applicableRole = applicableRole;
    }

    public Instant getAcceptedAt() {
        return acceptedAt;
    }

    public void setAcceptedAt(Instant acceptedAt) {
        this.acceptedAt = acceptedAt;
    }

    public String getIpAddress() {
        return ipAddress;
    }

    public void setIpAddress(String ipAddress) {
        this.ipAddress = ipAddress;
    }

    public String getUserAgent() {
        return userAgent;
    }

    public void setUserAgent(String userAgent) {
        this.userAgent = userAgent;
    }

    public String getAcceptanceContext() {
        return acceptanceContext;
    }

    public void setAcceptanceContext(String acceptanceContext) {
        this.acceptanceContext = acceptanceContext;
    }
}
