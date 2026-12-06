package com.nexus.modules.user.dto;

import com.nexus.modules.user.domain.AuthAuditEvent;
import java.time.Instant;

public class SecurityEventDTO {

    private String id;
    private String eventType;
    private String email;
    private String ipAddress;
    private String userAgent;
    private String details;
    private Instant createdAt;

    public SecurityEventDTO() {}

    public SecurityEventDTO(AuthAuditEvent event) {
        this.id = event.getId();
        this.eventType = event.getEventType();
        this.email = event.getEmail();
        this.ipAddress = event.getIpAddress();
        this.userAgent = event.getUserAgent();
        this.details = event.getDetails();
        this.createdAt = event.getCreatedAt();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }

    public String getUserAgent() { return userAgent; }
    public void setUserAgent(String userAgent) { this.userAgent = userAgent; }

    public String getDetails() { return details; }
    public void setDetails(String details) { this.details = details; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
