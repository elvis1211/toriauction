# MA TRẬN QUY TẮC NGHIỆP VỤ XUYÊN SUỐT (END-TO-END BUSINESS FLOW MATRIX)
**Dự án:** Nexus-Personal-Lab — Akatsuki v0.6  
**Tài liệu quy chuẩn nguồn:**
1. `Akatsuki_Dac_ta_Nghiep_vu_Tong_hop_v0.6_2026-11-07.docx`
2. `main_flows_business_rules_catalog (1).md`
3. `NEXUS_MASTER_BUSINESS_SPEC_v0.4.md`

---

## MA TRẬN ĐỐI CHIẾU QUY TẮC NGHIỆP VỤ (BUSINESS RULE MAPPING)

| Mã Quy Tắc (Rule ID) | Mô tả tóm tắt quy tắc | Trạng thái Nghiệp vụ | Triển khai Backend (Service / Method) | Cơ sở dữ liệu (Table / Column) | Kiểm thử xác minh (Test Method) | Gắn thẻ Môi trường |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BR-PROD-01** | Sản phẩm Fixed: 25-250 ký tự mô tả, 3-10 ảnh, dung lượng <= 2MB/ảnh. | ĐÃ CHỐT | `ProductServiceImpl.createProduct` | `products` (kind, description, images) | `ProductCatalogIntegrationTest.test01` | `VERIFIED_H2` |
| **BR-PROD-02** | Sản phẩm có serial định danh duy nhất bắt buộc số lượng tồn kho = 1. | ĐÃ CHỐT | `ProductServiceImpl.validateInventory` | `inventory_items` (sku, serial_no, quantity) | `ProductCatalogIntegrationTest.test07` | `VERIFIED_H2` |
| **BR-TASK-01** | Hàng đợi tác vụ dùng chung, cơ chế khóa lease 15 phút, tối đa 1 task đang xử lý. | ĐÃ CHỐT | `StaffTaskServiceImpl.claimTask`, `releaseTask` | `staff_tasks` (claimed_by, lease_expires_at) | `StaffTaskQueueIntegrationTest.testClaim` | `VERIFIED_H2` |
| **BR-KYC-01** | Xác thực danh tính người dùng trước khi tham gia đấu giá hoặc bán hàng. | ĐÃ CHỐT | `UserKycServiceImpl.submitKyc`, `reviewKyc` | `kyc_verifications` (status, id_front, id_back) | `UserKycSecurityTest.testKycReview` | `VERIFIED_H2` |
| **BR-CON-01** | Ký gửi Online: Thẩm định từ xa, gửi đề xuất giá v1, người bán có 48h để duyệt. | ĐÃ CHỐT | `ConsignmentServiceImpl.createAppraisalProposal` | `consignment_proposals` (proposal_v, response_due) | `ConsignmentWorkflowIntegrationTest.test02` | `VERIFIED_H2` |
| **BR-CON-02** | Ký gửi Premium: Bắt buộc nộp phí dịch vụ cam kết 250.000 VNĐ trước khi nhập kho. | ĐÃ CHỐT | `ConsignmentServiceImpl.recordServiceFeePayment` | `consignment_requests` (service_fee_paid) | `ConsignmentWorkflowIntegrationTest.test03` | `VERIFIED_H2` |
| **BR-CON-03** | Nhập kho Premium: Nhân viên kho kiểm định hiện vật, xác nhận custody hoặc ON_HOLD. | ĐÃ CHỐT | `ConsignmentServiceImpl.recordWarehouseReceipt` | `warehouse_receipts` (receipt_status, discrepancy) | `ConsignmentWorkflowIntegrationTest.test04` | `VERIFIED_H2` |
| **BR-BID-01** | Đấu giá hợp lệ: Giá đặt phải lớn hơn giá hiện tại tối thiểu một bước giá quy định. | ĐÃ CHỐT | `AuctionServiceImpl.placeBid` | `bids` (bid_amount), `auctions` (current_bid) | `AuctionConcurrencyTest.testValidBid` | `VERIFIED_H2` |
| **BR-BID-02** | Chống bắn tỉa (Anti-sniping): Đặt giá trong 10 phút cuối gia hạn thêm 3 phút (tối đa 30m). | ĐÃ CHỐT | `AuctionServiceImpl.placeBid` (anti-sniping check) | `auctions` (end_time, extension_count) | `AuctionConcurrencyTest.testAntiSniping` | `VERIFIED_H2` |
| **BR-DEP-01** | Ký quỹ cọc đấu giá: Phong tỏa số dư ví khi tham gia, tự động hoàn cọc cho người thua. | ĐÃ CHỐT | `AuctionDepositServiceImpl.lockDeposit`, `refund` | `auction_deposits` (status, locked_amount) | `AuctionConcurrencyTest.testDepositRefund` | `VERIFIED_H2` |
| **BR-AUC-03** | Mua ngay (Buy Now): Khách mua thành công kết thúc phiên ngay lập tức, chuyển sang tạo đơn. | ĐÃ CHỐT | `AuctionServiceImpl.buyNow` | `auctions` (status = ENDED, winning_bid) | `AuctionConcurrencyTest.testBuyNow` | `VERIFIED_H2` |
| **BR-AUC-04** | Bỏ cọc (Winner Default): Phạt trừ 20 điểm uy tín, tịch thu cọc (70% Seller, 30% Sàn), KHÔNG chuyển nhì. | ĐÃ CHỐT | `AuctionSettlementServiceImpl.processDefault` | `auction_defaults` (penalty_points, forfeit_ratio) | `AuctionConcurrencyTest.testWinnerDefault` | `VERIFIED_H2` |
| **BR-AUC-05** | Sau đấu giá: Sinh đơn hàng trong vòng 48h cho Người thắng để tiến hành thanh toán. | ĐÃ CHỐT | `AuctionSettlementServiceImpl.generateOrder` | `orders` (auction_id, order_type) | `AuctionConcurrencyTest.testWinnerOrder` | `VERIFIED_H2` |
| **BR-RES-01** | Giữ kho (Inventory Reservation): TTL 15 phút khi checkout, giải phóng tự động nếu quá hạn. | ĐÃ CHỐT | `OrderServiceImpl.checkout`, `expireReservations` | `inventory_reservations` (status, expires_at) | `OrderIntegrationTest.test01, test02` | `VERIFIED_H2` |
| **BR-PAY-01** | VNPay Callback: Xác minh chữ ký SHA512, chống replay, giao dịch quá TTL lưu LATE_PAYMENT. | ĐÃ CHỐT | `PaymentServiceImpl.processVNPayCallback` | `payment_attempts` (status, signature, vnp_txn_ref) | `OrderIntegrationTest.test03, test04` | `VERIFIED_H2` |
| **BR-SHIP-01** | Giao hàng GHN: Khởi tạo vận đơn, SLA bàn giao 48h (cảnh báo) và 72h (vi phạm SLA). | ĐÃ CHỐT | `ShippingServiceImpl.createShipment` | `shipments` (tracking_no, handover_deadline) | `OrderIntegrationTest.test05, test06` | `VERIFIED_H2` |
| **BR-CAN-01** | Hủy đơn trước bàn giao: Người mua yêu cầu, Người bán duyệt. Chặn hủy khi đã HANDED_OVER. | ĐÃ CHỐT | `OrderServiceImpl.processCancellation` | `orders` (cancellation_status, settlement_status) | `OrderIntegrationTest.test08` | `VERIFIED_H2` |
| **BR-RET-01** | Đổi trả trong 7 ngày kể từ DELIVERED: Tối thiểu 3 ảnh bằng chứng, phân loại nơi nhận. | ĐÃ CHỐT | `ReturnRefundServiceImpl.requestReturn` | `return_requests` (reason, evidence_urls) | `OrderIntegrationTest.test09` | `VERIFIED_H2` |
| **BR-RET-02** | Kiểm định hàng trả về: Bắt buộc lập biên bản trước khi Kế toán bấm lệnh hoàn tiền. | ĐÃ CHỐT | `ReturnRefundServiceImpl.confirmReturnReceipt` | `return_requests` (inspection_passed, notes) | `OrderIntegrationTest.test10` | `VERIFIED_H2` |
| **BR-FIN-01** | Đối soát thu hộ COD: Giao hàng thành công != PAID. Chỉ xác nhận PAID khi đối soát tiền. | ĐÃ CHỐT | `OrderServiceImpl.reconcileCodPayment` | `orders` (payment_status = PAID) | `OrderIntegrationTest.test07` | `VERIFIED_H2` |
| **BR-FIN-02** | Tạm giữ Payout 7 ngày: Đơn giao thành công giữ tiền 7 ngày trước khi mở cổng giải ngân. | ĐÃ CHỐT | `ShippingServiceImpl.updateDeliveryStatus` | `payout_records` (hold_until = now() + 7d) | `OrderIntegrationTest.test11` | `VERIFIED_H2` |
| **BR-FIN-03** | Khóa tranh chấp Payout: Yêu cầu đổi trả lập tức đưa Payout về DISPUTE_LOCKED. | ĐÃ CHỐT | `ReturnRefundServiceImpl.requestReturn` | `payout_records` (status = DISPUTE_LOCKED) | `OrderIntegrationTest.test09` | `VERIFIED_H2` |
| **BR-FP-01** | Chính sách phí ký gửi Premium: 250.000 VNĐ phí cố định ban đầu cho một lượt thẩm định. | ĐÃ CHỐT | `ConsignmentServiceImpl.recordServiceFeePayment` | `consignment_requests` (service_fee_amount) | `ConsignmentWorkflowIntegrationTest.test03` | `VERIFIED_H2` |
| **BR-FP-02** | Tỷ lệ hoa hồng sàn: Đề xuất 5%-10%. Chưa chốt chính thức -> Khóa giải ngân `BLOCKED_BY_POLICY`. | CẦN CHỐT | `PayoutServiceImpl.applyApprovedFeePolicy` | `payout_records` (fee_policy_status, is_blocked) | `OrderIntegrationTest.test11` | `VERIFIED_H2` |
