package com.nexus.common.exception;

import org.springframework.http.HttpStatus;

/**
 * Standardized Business Error Codes for Nexus Platform
 * As defined in Phase 5 API Contract Freeze
 */
public enum ErrorCode {

    // General & Validation
    INTERNAL_SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Đã xảy ra lỗi nội bộ hệ thống."),
    INVALID_REQUEST_PAYLOAD(HttpStatus.BAD_REQUEST, "Dữ liệu yêu cầu không hợp lệ."),
    BAD_REQUEST(HttpStatus.BAD_REQUEST, "Yêu cầu không hợp lệ."),
    RESOURCE_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy tài nguyên yêu cầu."),
    ORDER_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng."),
    METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "Phương thức HTTP không được hỗ trợ."),
    CONFLICT(HttpStatus.CONFLICT, "Xung đột dữ liệu hoặc tài nguyên đã tồn tại."),

    // Authentication & Access Control
    BLOCKED_BY_EMAIL_PROVIDER(HttpStatus.SERVICE_UNAVAILABLE, "Dịch vụ gửi email chưa sẵn sàng hoặc chưa được cấu hình. Không thể gửi mã OTP thực tế."),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "Yêu cầu đăng nhập để thực hiện thao tác."),
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không chính xác."),
    USER_ALREADY_EXISTS(HttpStatus.CONFLICT, "Địa chỉ email đã được sử dụng."),
    OTP_INVALID_OR_EXPIRED(HttpStatus.BAD_REQUEST, "Mã OTP không đúng hoặc đã hết hạn."),
    OTP_COOLDOWN_ACTIVE(HttpStatus.TOO_MANY_REQUESTS, "Vui lòng chờ hết thời gian chờ trước khi yêu cầu mã mới."),
    ACCOUNT_NOT_VERIFIED(HttpStatus.FORBIDDEN, "Tài khoản chưa được kích hoạt. Vui lòng xác minh mã OTP trước khi đăng nhập."),
    TOKEN_REUSE_DETECTED(HttpStatus.UNAUTHORIZED, "Phát hiện phiên truy cập bất thường. Toàn bộ phiên đăng nhập đã bị hủy vì an toàn."),
    ACCOUNT_INACTIVE(HttpStatus.FORBIDDEN, "Tài khoản đã bị tạm khóa."),
    ACCESS_DENIED(HttpStatus.FORBIDDEN, "Bạn không có quyền thực hiện thao tác này."),
    SELLER_ROLE_REQUIRED(HttpStatus.FORBIDDEN, "Thao tác này yêu cầu tài khoản đã được cấp quyền Người bán."),
    SELF_PURCHASE_FORBIDDEN(HttpStatus.FORBIDDEN, "Người bán không được phép mua sản phẩm của chính mình."),
    SHILL_BIDDING_FORBIDDEN(HttpStatus.FORBIDDEN, "Người bán không được phép tham gia đặt giá trên vật phẩm của chính mình."),
    OPERATIONAL_STAFF_TRADING_BLOCKED(HttpStatus.FORBIDDEN, "Nhân viên vận hành và quản trị viên không được phép giao dịch thương mại."),

    // Catalog & Inventory
    PRODUCT_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm."),
    OUT_OF_STOCK(HttpStatus.CONFLICT, "Sản phẩm đã hết hàng hoặc không đủ tồn kho khả dụng."),
    STOCK_RESERVATION_EXPIRED(HttpStatus.CONFLICT, "Thời gian giữ hàng 15 phút đã hết hạn."),
    CONSIGNMENT_PRODUCT_LOCKED(HttpStatus.BAD_REQUEST, "Sản phẩm ký gửi đang trong lịch đấu giá không thể chỉnh sửa."),
    CUSTODY_VERIFICATION_REQUIRED(HttpStatus.CONFLICT, "Hàng ký gửi kho Akatsuki bắt buộc phải có biên bản nhập kho."),

    // Cart & Checkout
    CART_ITEM_NOT_FOUND(HttpStatus.NOT_FOUND, "Sản phẩm không có trong giỏ hàng."),
    MULTI_SELLER_CHECKOUT_UNSUPPORTED(HttpStatus.BAD_REQUEST, "Vui lòng thanh toán riêng từng người bán để đảm bảo vận chuyển chính xác."),

    // Payment & Settlement
    DIRECT_TOPUP_BLOCKED(HttpStatus.FORBIDDEN, "Nạp tiền tự do bị vô hiệu hóa trong môi trường thực tế khi không có hóa đơn/chứng từ cổng thanh toán."),
    PAYMENT_ATTEMPT_STILL_PENDING(HttpStatus.BAD_REQUEST, "Giao dịch thanh toán trước đó đang chờ phản hồi, vui lòng không thử lại liên tục."),
    INSUFFICIENT_AVAILABLE_BALANCE(HttpStatus.PAYMENT_REQUIRED, "Số dư khả dụng trong ví không đủ để thực hiện giao dịch."),
    PAYOUT_MINIMUM_AMOUNT_UNMET(HttpStatus.BAD_REQUEST, "Số tiền rút tối thiểu là 100.000 VNĐ."),

    // Logistics & Orders
    CANCEL_REQUEST_AFTER_HANDOFF_FORBIDDEN(HttpStatus.BAD_REQUEST, "Không thể hủy đơn vì kiện hàng đã được bàn giao cho đơn vị vận chuyển."),
    RETURN_WINDOW_EXPIRED(HttpStatus.BAD_REQUEST, "Thời hạn yêu cầu trả hàng (7 ngày kể từ lúc nhận) đã kết thúc."),
    RETURN_RECEIPT_REQUIRES_SHIPMENT(HttpStatus.BAD_REQUEST, "Bắt buộc phải có thông tin vận đơn gửi trả trước khi xác nhận nhập kho."),
    DELIVERY_ISSUE_INVALID_STATE(HttpStatus.BAD_REQUEST, "Chỉ có thể ghi nhận sự cố khi đơn hàng đã bàn giao cho bưu tá."),

    // Auctions & Bidding
    AUCTION_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy phiên đấu giá."),
    INSUFFICIENT_DEPOSIT_BALANCE(HttpStatus.PAYMENT_REQUIRED, "Số dư khả dụng trong ví không đủ để đặt cọc (yêu cầu tối thiểu 10% giá khởi điểm)."),
    BID_AMOUNT_BELOW_MINIMUM(HttpStatus.BAD_REQUEST, "Mức giá đặt phải lớn hơn hoặc bằng bước giá tối thiểu quy định."),
    BID_UNIT_STEP_MISMATCH(HttpStatus.BAD_REQUEST, "Mức giá đặt không khớp với đơn vị bước giá làm tròn."),
    HIGHEST_BIDDER_CANNOT_OUTBID_SELF(HttpStatus.CONFLICT, "Bạn đang là người trả giá cao nhất, không thể tự đặt giá đè lên chính mình."),
    AUCTION_NOT_IN_LIVE_WINDOW(HttpStatus.CONFLICT, "Phiên đấu giá chưa mở hoặc đã kết thúc thời gian trả giá."),
    WINNER_PAYMENT_DEADLINE_EXPIRED(HttpStatus.CONFLICT, "Thời hạn 24 giờ thanh toán đơn trúng đấu giá đã kết thúc."),

    // Reputation Restrictions
    REPUTATION_TOO_LOW_FOR_COD(HttpStatus.FORBIDDEN, "Điểm uy tín dưới 80, phương thức thanh toán COD bị tạm khóa."),
    REPUTATION_TOO_LOW_FOR_AUCTION(HttpStatus.FORBIDDEN, "Điểm uy tín dưới 50, tài khoản bị tạm dừng quyền đặt cọc đấu giá."),
    REPUTATION_TOO_LOW_FOR_SELLING(HttpStatus.FORBIDDEN, "Điểm uy tín người bán dưới 50, quyền đăng bán sản phẩm bị tạm khóa."),

    // Staff Task Queue & Permissions (Akatsuki v0.6)
    TASK_ALREADY_CLAIMED(HttpStatus.CONFLICT, "Nhiệm vụ này đã được tiếp nhận bởi nhân viên khác."),
    TASK_LEASE_EXPIRED(HttpStatus.BAD_REQUEST, "Thời hạn giữ quyền xử lý nhiệm vụ đã hết hạn."),
    CONCURRENT_TASK_LIMIT_EXCEEDED(HttpStatus.BAD_REQUEST, "Số lượng nhiệm vụ đang xử lý vượt quá giới hạn cho phép.");

    private final HttpStatus httpStatus;
    private final String defaultMessage;

    ErrorCode(HttpStatus httpStatus, String defaultMessage) {
        this.httpStatus = httpStatus;
        this.defaultMessage = defaultMessage;
    }

    public HttpStatus getHttpStatus() {
        return httpStatus;
    }

    public String getDefaultMessage() {
        return defaultMessage;
    }
}
