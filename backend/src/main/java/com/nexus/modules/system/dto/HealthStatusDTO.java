package com.nexus.modules.system.dto;

import java.time.Instant;
import java.util.Map;

/**
 * System Health Status DTO
 */
public class HealthStatusDTO {

    private String status;
    private String version;
    private String environment;
    private Instant timestamp;
    private Map<String, Object> details;

    public HealthStatusDTO() {}

    public HealthStatusDTO(String status, String version, String environment, Map<String, Object> details) {
        this.status = status;
        this.version = version;
        this.environment = environment;
        this.timestamp = Instant.now();
        this.details = details;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getVersion() {
        return version;
    }

    public void setVersion(String version) {
        this.version = version;
    }

    public String getEnvironment() {
        return environment;
    }

    public void setEnvironment(String environment) {
        this.environment = environment;
    }

    public Instant getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(Instant timestamp) {
        this.timestamp = timestamp;
    }

    public Map<String, Object> getDetails() {
        return details;
    }

    public void setDetails(Map<String, Object> details) {
        this.details = details;
    }
}
