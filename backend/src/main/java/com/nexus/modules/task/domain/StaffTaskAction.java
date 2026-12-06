package com.nexus.modules.task.domain;

/**
 * Hành động lưu vết trong lịch sử chuyển giao nhiệm vụ (Task Assignment History)
 */
public enum StaffTaskAction {
    CREATED,
    CLAIMED,
    RELEASED,
    EXPIRED,
    REASSIGNED,
    COMPLETED
}
