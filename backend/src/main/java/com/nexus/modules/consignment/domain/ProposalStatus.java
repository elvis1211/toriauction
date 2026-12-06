package com.nexus.modules.consignment.domain;

/**
 * Trạng thái đề xuất thẩm định giá đấu giá (Appraisal Proposal) có versioning
 */
public enum ProposalStatus {
    DRAFT,
    SUBMITTED,
    ACCEPTED,
    SUPERSEDED,
    REJECTED
}
