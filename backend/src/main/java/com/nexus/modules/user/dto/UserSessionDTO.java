package com.nexus.modules.user.dto;

import com.nexus.modules.user.domain.RefreshTokenSession;
import java.time.Instant;

public class UserSessionDTO {

    private String id;
    private String deviceInfo;
    private String ipAddress;
    private Instant createdAt;
    private Instant expiresAt;
    private boolean revoked;

    public UserSessionDTO() {}

    public UserSessionDTO(RefreshTokenSession session) {
        this.id = session.getId();
        this.deviceInfo = session.getDeviceInfo();
        this.ipAddress = session.getIpAddress();
        this.createdAt = session.getCreatedAt();
        this.expiresAt = session.getExpiresAt();
        this.revoked = session.isRevoked();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getDeviceInfo() { return deviceInfo; }
    public void setDeviceInfo(String deviceInfo) { this.deviceInfo = deviceInfo; }

    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getExpiresAt() { return expiresAt; }
    public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }

    public boolean isRevoked() { return revoked; }
    public void setRevoked(boolean revoked) { this.revoked = revoked; }
}
