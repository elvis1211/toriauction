package com.nexus.modules.consignment.domain;

/**
 * Trạng thái vòng đời hồ sơ Ký gửi Đấu giá Akatsuki v0.6 [CHỐT]
 */
public enum ConsignmentStatus {
    DRAFT,
    SUBMITTED,
    PROPOSAL_PENDING,
    PROPOSAL_ACCEPTED,
    FEE_PAID,
    SCHEDULED,
    ACTIVE,
    UNSOLD,
    SETTLED,
    CANCELLED,
    WITHDRAWN
}
