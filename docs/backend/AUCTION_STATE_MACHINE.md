# AUCTION STATE MACHINE & LIFECYCLE TRANSITIONS

**Dự án:** `Nexus-Personal-Lab`  
**Phiên bản:** Akatsuki v0.6  
**Module:** Auction Domain (`com.nexus.backend.auction`)

---

## 1. SƠ ĐỒ TRẠNG THÁI PHIÊN ĐẤU GIÁ (AUCTION LIFECYCLE)

```mermaid
stateDiagram-v2
    [*] --> SCHEDULED: staffScheduleAuction() [Cần thẩm định ACCEPTED]
    SCHEDULED --> LIVE: staffActivateAuction() / Scheduler [opensAt reached]
    SCHEDULED --> CANCELLED: staffCancelAuction() [Lý do >= 10 ký tự]

    state LIVE {
        [*] --> InProgress
        InProgress --> InProgress: buyerPlaceBid() [Anti-sniping: +180s nếu < 600s]
        InProgress --> InProgress: buyerLockDeposit() [Khóa 10% Start Price]
    }

    LIVE --> SOLD: buyerBuyNow() [Mua ngay tức thì]
    LIVE --> SOLD: staffCloseAuction() [Highest Bid >= Reserve Price]
    LIVE --> UNSOLD: staffCloseAuction() [Highest Bid < Reserve Price HOẶC Không có Bid]
    LIVE --> CANCELLED: staffCancelAuction() [Hoàn trả 100% cọc]

    SOLD --> COMPLETED: financeConfirmWinnerPayment() [Thanh toán 24h]
    SOLD --> DEFAULTED: financeProcessWinnerDefault() [Bùng cọc 24h: 70/30 split & -20 uy tín]

    CANCELLED --> [*]
    UNSOLD --> [*]
    COMPLETED --> [*]
    DEFAULTED --> [*]
```

---

## 2. MA TRẬN CHUYỂN ĐỔI TRẠNG THÁI (STATE TRANSITION MATRIX)

| Trạng thái Hiện tại | Trạng thái Đích | Tác nhân / Sự kiện | Điều kiện tiên quyết & Xử lý đi kèm |
|---|---|---|---|
| **Mới tạo** | `SCHEDULED` | Nhân viên AUCTION lên lịch | Hồ sơ ký gửi hợp lệ (`checkSchedulingEligibility` thành công). `opensAt < endsAt`. |
| `SCHEDULED` | `LIVE` | Nhân viên AUCTION hoặc Timer kích hoạt | Đến hoặc quá thời điểm `opensAt`. Cho phép nhận cọc và đặt giá. |
| `SCHEDULED` | `CANCELLED` | Nhân viên AUCTION hủy phiên | Lý do hủy $\ge 10$ ký tự. Hoàn tiền cọc (nếu có). |
| `LIVE` | `LIVE` (Extension) | Buyer đặt giá hợp lệ trong 10 phút cuối | Thời gian còn lại $\le 600$ giây. Gia hạn thêm 180 giây (`extensionCount++`). Ghi nhận `auction_extensions`. |
| `LIVE` | `SOLD` | Buyer thực hiện Mua ngay (Buy Now) | Có cấu hình `buyNowPrice`. Người mua có đủ cọc. Đóng phiên tức thì, hoàn cọc người khác, sinh `WinnerPaymentObligation`. |
| `LIVE` | `SOLD` | Nhân viên AUCTION đóng phiên | Đã hết giờ (`Instant.now() >= endsAt`). Có bid và `highestBid >= reservePrice`. Hoàn cọc người thua, sinh `WinnerPaymentObligation`. |
| `LIVE` | `UNSOLD` | Nhân viên AUCTION đóng phiên | Không có bid nào HOẶC `highestBid < reservePrice`. Hoàn trả 100% cọc cho toàn bộ người tham gia. |
| `LIVE` | `CANCELLED` | Nhân viên AUCTION hủy sự cố | Lý do $\ge 10$ ký tự. Hoàn 100% cọc cho toàn bộ người tham gia. |
| `SOLD` | `COMPLETED` | Nhân viên FINANCE xác nhận tiền | Người thắng thanh toán đủ phần còn lại trong 24 giờ. `obligation.status = PAID`. Ghi nhận giao dịch mua hàng. |
| `SOLD` | `DEFAULTED` | Nhân viên FINANCE xác nhận bùng | Quá hạn 24 giờ mà không thanh toán. Cọc của người thắng chuyển `FORFEITED`. Phân chia 70% ví Người bán, 30% quỹ Sàn. Trừ 20 điểm uy tín Buyer. |

---

## 3. VÒNG ĐỜI TIỀN CỌC (DEPOSIT STATE MACHINE)

```mermaid
stateDiagram-v2
    [*] --> LOCKED: buyerLockDeposit() [10% Starting Price]
    
    LOCKED --> RETURNED: Phiên UNSOLD / Bị hủy (CANCELLED) / Người khác trả giá cao hơn khi kết thúc
    LOCKED --> APPLIED: Người thắng đấu giá (SOLD / Buy Now)
    APPLIED --> SETTLED: Thanh toán nốt số tiền còn lại (COMPLETED)
    APPLIED --> FORFEITED: Bùng cọc quá 24h (DEFAULTED)
    
    RETURNED --> [*]
    SETTLED --> [*]
    FORFEITED --> [*]
```

### Chi tiết các trạng thái cọc:
1. **`LOCKED`**: Tiền nằm trong ví người dùng ở cột `locked_balance`. Không thể dùng để rút hay mua món hàng khác.
2. **`RETURNED`**: Đã giải phóng khỏi `locked_balance` và cộng trả lại `available_balance`. Có thể sử dụng ngay.
3. **`APPLIED`**: Tiền cọc được tính gộp vào đợt thanh toán đơn hàng trúng đấu giá của Buyer.
4. **`FORFEITED`**: Tiền cọc bị trừ khỏi ví và phân bổ vĩnh viễn:
   - 70% sang `available_balance` của ví Seller.
   - 30% sang ví quản trị của Sàn giao dịch.
