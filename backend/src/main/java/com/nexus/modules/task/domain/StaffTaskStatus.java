package com.nexus.modules.task.domain;

/**
 * Trạng thái vòng đời của nhiệm vụ trong hàng đợi chung (Shared Task Queue)
 */
public enum StaffTaskStatus {
    PENDING,
    IN_PROGRESS,
    COMPLETED,
    RELEASED,
    EXPIRED,
    REASSIGNED
}
