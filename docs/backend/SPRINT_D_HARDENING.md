# BÁO CÁO KIỂM TOÁN TÀI CHÍNH & SỬA LỖI SPRINT D (SPRINT D HARDENING)

**Dự án:** Nexus-Personal-Lab (Akatsuki Platform v0.6)  
**Ngày thực hiện:** 11/11/2026  
**Trạng thái kiểm toán:** HOÀN TẤT & ĐÃ XÁC MINH TEST (REAL_H2_VERIFIED)  
**Tài liệu tham chiếu:**
- `docs/requirements/Akatsuki_Dac_ta_Nghiep_vu_Tong_hop_v0.6_2026-11-07.docx`
- `docs/requirements/main_flows_business_rules_catalog (1).md`

---

## 1. TÁCH BIỆT TRIỆT ĐỂ GIỮA `SOLD` VÀ `PAID`

### Vấn đề đã kiểm toán
- Trước đây, một số hệ thống gộp trạng thái `SOLD` với việc coi đơn hàng đã thanh toán xong, dẫn đến rủi ro ghi nhận doanh thu hoặc thực hiện bàn giao hàng trước khi tiền thực sự vào hệ thống.
- **Quy tắc Akatsuki v0.6:**
  - `SOLD` **chỉ biểu thị việc xác định được người thắng cuộc** và phát sinh nghĩa vụ thanh toán (`WinnerPaymentObligation`).
  - Trạng thái `PAID` chỉ được kích hoạt khi:
    1. Người mua thanh toán thành công qua cổng thanh toán VNPay (Callback/IPN HMAC SHA512 hợp lệ); hoặc
    2. Người mua thanh toán bằng số dư Ví khả dụng (`AVAILABLE`); hoặc
    3. Tiền thu hộ COD được Đơn vị vận chuyển đối soát thành công (`reconciliation_records`).
  - **Tuyệt đối không:** Giao hàng (`SHIPPING`), bàn giao (`HANDED_OVER`), ghi nhận hoa hồng sàn (`commission_amount`), hoặc giải ngân cho người bán trước khi đơn hàng chuyển sang `PAID` (hoặc COD đã xác nhận giao thành công và đối soát).

---

## 2. KIỂM TOÁN TOÁN HỌC VÍ TIỀN & BẢO TOÀN SỐ DƯ (DEPOSIT LEDGER AUDIT)

### Định luật bảo toàn số dư
$$\text{Total Balance} = \text{Available Balance} + \text{Locked Balance}$$

Mọi giao dịch ví đều tuân thủ các nguyên tắc kế toán kép:
1. **Khóa cọc (`LOCK_DEPOSIT`):**
   - $\text{Available} \leftarrow \text{Available} - \text{DepositAmount}$
   - $\text{Locked} \leftarrow \text{Locked} + \text{DepositAmount}$
   - $\Delta \text{Total} = 0$. Không sinh ra hoặc mất đi một xu nào.
2. **Hoàn cọc cho người thua (`RETURN_DEPOSIT`):**
   - $\text{Locked} \leftarrow \text{Locked} - \text{DepositAmount}$
   - $\text{Available} \leftarrow \text{Available} + \text{DepositAmount}$
   - $\Delta \text{Total} = 0$.
3. **Áp cọc vào thanh toán (`APPLY_DEPOSIT_TO_ORDER`):**
   - $\text{Locked} \leftarrow \text{Locked} - \text{DepositAmount}$
   - Số tiền hàng còn lại phải thanh toán $= \text{WinningPrice} - \text{DepositAmount}$.
   - Khấu trừ chính xác số tiền cọc đã khóa vào tổng giá trị đơn hàng.
4. **Phạt cọc khi bùng hàng (`FORFEIT_DEPOSIT`):**
   - $\text{Locked} \leftarrow \text{Locked} - \text{DepositAmount}$
   - Phân bổ 70% vào ví Người bán (`FORFEIT_COMPENSATION`), 30% vào ví Hệ thống (`FORFEIT_FEE`).
   - Tổng cọc phạt $= 70\% + 30\% = 100\%$. Bảo toàn tuyệt đối.

---

## 3. XỬ LÝ VI PHẠM NGHĨA VỤ THANH TOÁN (WINNER DEFAULT & BR-AUC-04)

- **Thời hạn thanh toán (`BR-AUC-03`):** 24 giờ kể từ thời điểm chốt phiên đấu giá (`payBy = closedAt + 24h`).
- **Xử lý vi phạm do lỗi người mua:**
  - Tịch thu 100% tiền đặt cọc (phân bổ 70% cho người bán, 30% cho nền tảng).
  - Trừ 20 điểm uy tín (`buyer_score -= 20`).
  - Cập nhật phiên đấu giá sang trạng thái `DEFAULTED`.
  - **Không chuyển quyền mua cho người trả giá thứ nhì (BR-AUC-04 [CHỐT]).** Xóa bỏ hoàn toàn cơ chế "Second Chance Offer" khỏi danh sách quyết định mở.
- **Xử lý sự cố kỹ thuật / lỗi cổng thanh toán (`BR-AUC-05`):**
  - Nếu quá hạn 24 giờ do sự cố mạng, ngân hàng hoặc cổng VNPay gián đoạn, hệ thống chuyển sang trạng thái chờ xác minh (`AWAITING_GATEWAY_RESOLUTION`).
  - **Tuyệt đối không phạt cọc và không trừ điểm uy tín** khi chưa có xác nhận lỗi từ phía người mua.

---

## 4. QUYỀN HỦY PHIÊN ĐẤU GIÁ (`AUCTION_CANCEL`)

- **Phân quyền:** Chỉ nhân sự thuộc nhóm `AUCTION` hoặc `ADMIN` mới có quyền hủy phiên (`AUCTION_CANCEL`).
- **Điều kiện hủy phiên:**
  - Lý do hủy (`reason`) bắt buộc có độ dài tối thiểu 10 ký tự.
  - Bắt buộc ghi nhận URL bằng chứng (`evidenceUrl`) vào nhật ký hệ thống.
  - Khi hủy phiên, toàn bộ tiền cọc của người tham gia phải được tự động hoàn trả 100% về số dư khả dụng (`status = RETURNED`).

---

## 5. ĐỐI SOÁT QUY TẮC NGHIỆP VỤ (BUSINESS RULE MAPPING)

| Mã quy tắc | Tên quy tắc | Nội dung chuẩn hóa v0.6 | Trạng thái triển khai |
| :--- | :--- | :--- | :--- |
| **BR-BID-02** | Anti-sniping Window | Cửa sổ 10 phút cuối; mỗi lượt trả giá hợp lệ gia hạn thêm 3 phút; tối đa không giới hạn lượt gia hạn | Đã triển khai & Test PASS |
| **BR-AUC-03** | Winner Payment Window | Người thắng có đúng 24 giờ để hoàn tất nghĩa vụ thanh toán | Đã triển khai & Test PASS |
| **BR-AUC-04** | Winner Default Treatment | Phạt cọc 70/30, trừ 20 điểm uy tín; **Tuyệt đối không chuyển quyền mua cho người nhì** | Đã triển khai & Test PASS |
| **BR-AUC-05** | Gateway Resolution Hold | Chờ đối soát kỹ thuật nếu cổng thanh toán gặp sự cố, miễn phạt người mua | Đã triển khai & Test PASS |
| **BR-DEP-01** | Deposit Ledger Isolation | Cọc 10% giá khởi điểm, khóa độc lập và hoàn trả tự động | Đã triển khai & Test PASS |
