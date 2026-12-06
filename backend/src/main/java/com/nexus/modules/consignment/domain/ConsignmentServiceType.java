package com.nexus.modules.consignment.domain;

/**
 * Hình thức ký gửi đấu giá Akatsuki v0.6 [CHỐT]
 * ONLINE: Người bán tự bảo quản hiện vật tại kho riêng, tự đóng gói giao GHN khi thắng.
 * PREMIUM: Gửi hiện vật về kho Akatsuki kiểm định thực tế, lưu kho an ninh cao, sàn chụp ảnh & gửi GHN.
 */
public enum ConsignmentServiceType {
    ONLINE,
    PREMIUM
}
