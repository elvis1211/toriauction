package com.nexus.modules.order.domain;

public enum ReturnReason {
    DEFECTIVE,             // Hàng lỗi, hư hại kỹ thuật
    MISDESCRIPTION,        // Sai mô tả nghiêm trọng
    TRANSIT_DAMAGE,        // Bể vỡ, hư hỏng trong quá trình vận chuyển
    MISSING_ACCESSORIES    // Thiếu phụ kiện đã cam kết
}
