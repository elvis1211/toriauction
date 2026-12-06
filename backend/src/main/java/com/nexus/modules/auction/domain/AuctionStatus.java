package com.nexus.modules.auction.domain;

/**
 * Trạng thái phiên đấu giá Akatsuki v0.6 [CHỐT]
 * Khớp chuẩn với check constraint DB: SCHEDULED, LIVE, SOLD, UNSOLD, DEFAULTED, CANCELLED
 */
public enum AuctionStatus {
    SCHEDULED,
    LIVE,
    SOLD,
    UNSOLD,
    DEFAULTED,
    CANCELLED
}
