# AUCTION DEPOSIT LEDGER & REPUTATION PENALTY SYSTEM

**Dự án:** `Nexus-Personal-Lab`  
**Phiên bản:** Akatsuki v0.6  
**Module:** Financial Ledger & Penalty Settlement

---

## 1. NGUYÊN TẮC HẠCH TOÁN SỔ CÁI TIỀN CỌC (DEPOSIT LEDGER)

Hệ thống tuân thủ nguyên tắc kế toán kép phân lập giữa **Số dư khả dụng (Available Balance)** và **Số dư đóng băng (Locked Balance)**:

$$\text{Total Balance} = \text{Available Balance} + \text{Locked Balance}$$

Mọi biến động số dư đều phải đi kèm với một bản ghi lịch sử tương ứng trong bảng `wallet_transactions` để đảm bảo khả năng kiểm toán tài chính độc lập.

---

## 2. CÁC NGHIỆP VỤ BIẾN ĐỘNG SỐ DƯ TIỀN CỌC

### 2.1. Khóa cọc tham gia (Lock Deposit)
- **Mã giao dịch:** `DEPOSIT_LOCK`
- **Tác động:**
  - $\text{Available Balance} \leftarrow \text{Available Balance} - \text{DepositAmount}$
  - $\text{Locked Balance} \leftarrow \text{Locked Balance} + \text{DepositAmount}$
  - Trạng thái bản ghi `deposits`: `LOCKED`.

### 2.2. Hoàn cọc (Refund Deposit)
- Áp dụng khi: Phiên không thành (`UNSOLD`), phiên bị hủy (`CANCELLED`), hoặc Người tham gia không trúng đấu giá khi phiên kết thúc (`SOLD`).
- **Mã giao dịch:** `DEPOSIT_REFUND`
- **Tác động:**
  - $\text{Locked Balance} \leftarrow \text{Locked Balance} - \text{DepositAmount}$
  - $\text{Available Balance} \leftarrow \text{Available Balance} + \text{DepositAmount}$
  - Trạng thái bản ghi `deposits`: `RETURNED`.

### 2.3. Khấu trừ cọc vào thanh toán trúng đấu giá (Apply Deposit)
- Áp dụng cho: Người thắng đấu giá (`Winner`).
- **Mã giao dịch:** `DEPOSIT_APPLIED`
- **Tác động:**
  - $\text{Locked Balance} \leftarrow \text{Locked Balance} - \text{DepositAmount}$
  - Trạng thái bản ghi `deposits`: `APPLIED`.
  - Số tiền cần thanh toán còn lại: $\text{Remaining} = \text{WinningPrice} - \text{DepositAmount}$.

### 2.4. Tịch thu cọc do bùng thanh toán (Forfeit Deposit - Tỷ lệ 70 / 30)
- Áp dụng khi: Người thắng không thanh toán phần tiền còn lại trong vòng 24 giờ kể từ khi đóng phiên.
- **Tác động:**
  - Trạng thái bản ghi `deposits`: `FORFEITED`.
  - Trạng thái phiên: `DEFAULTED`.
  - Khấu trừ khỏi `locked_balance` của ví Winner:
    $$\text{Winner Locked Balance} \leftarrow \text{Winner Locked Balance} - \text{DepositAmount}$$
  - **Phân bổ 70% vào Ví Người bán (Seller Compensation):**
    $$\text{Seller Share} = \text{DepositAmount} \times 0.70$$
    - $\text{Seller Available Balance} \leftarrow \text{Seller Available Balance} + \text{Seller Share}$
    - Giao dịch ví Seller: `DEPOSIT_FORFEIT_SELLER`
  - **Phân bổ 30% vào Quỹ Sàn giao dịch (Platform Fee):**
    $$\text{Platform Share} = \text{DepositAmount} \times 0.30$$
    - Giao dịch ví sàn: `DEPOSIT_FORFEIT_PLATFORM`

---

## 3. HỆ THỐNG TRỪ ĐIỂM UY TÍN (REPUTATION PENALTY - BR-REP-01)

### 3.1. Quy tắc phạt điểm bùng cọc
- Mỗi hành vi vi phạm nghĩa vụ thanh toán của người trúng đấu giá sẽ bị phạt khấu trừ đích danh **20 điểm uy tín**.
- Điểm uy tín được lưu trong bảng `users` (`reputation_score`, mặc định ban đầu là 100 điểm).
- Công thức: $\text{Reputation} \leftarrow \max(0, \text{Reputation} - 20)$.

### 3.2. Tính lũy kế và phòng chống phạt trùng (Idempotency)
- Mọi lần trừ điểm đều ghi lại trong bảng `reputation_logs`:
  - `user_id`: ID người vi phạm.
  - `points_changed`: `-20`.
  - `reason`: `BÙNG CỌC ĐẤU GIÁ: Vi phạm nghĩa vụ thanh toán trong 24h đối với phiên {auctionId}`.
  - `reference_id`: Mã phiên đấu giá `{auctionId}`.
- Kiểm tra tính lũy kế:
```java
if (reputationLogRepository.existsByUserIdAndReferenceId(winner.getId(), auction.getId().toString())) {
    log.info("Người dùng đã bị trừ điểm uy tín cho phiên này trước đó. Bỏ qua.");
} else {
    // Thực hiện trừ 20 điểm và lưu log
}
```
Ngăn chặn hoàn toàn việc trừ điểm nhiều lần nếu nhân viên bấm xử lý bùng cọc lặp lại.
