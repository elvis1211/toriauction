# SPRINT C HARDENING — BUSINESS RULE VERIFICATION & AUDIT REPORT

**Dự án:** `Nexus-Personal-Lab` (Độc lập, không sửa repo gốc Nexus)  
**Thời gian thực hiện:** 2026-11-11  
**Phạm vi:** Kiểm tra, sửa sai lệch và gia cố các quy tắc nghiệp vụ P0/P1 cho Sprint C Online/Premium Consignment.

---

## 1. TỔNG QUAN CÁC ĐIỂM SỬA P0 / P1

Theo yêu cầu chuẩn hóa theo **Akatsuki Business Specification v0.6** và **Main Flows Catalog**, hệ thống đã kiểm toán và khắc phục 5 sai lệch quan trọng sau:

| Mã | Hạng mục | Sai lệch trước đây | Trạng thái sau Hardening | Bằng chứng kiểm thử |
|---|---|---|---|---|
| **A1** | Tiền cọc đấu giá (Deposit) trong Biên bản Định giá | Trước đây có hiểu nhầm hoặc nguy cơ khóa ví người bán khi lập biên bản | **Chỉ là giá trị dự tính** (`10% Starting Price [CHỐT]`). Số dư ví của Buyer/Seller **KHÔNG** bị phong tỏa tại bước Định giá này. Chỉ khi Buyer tham gia đấu giá thực sự ở Sprint D mới khóa cọc. | `ConsignmentIntegrationTest.test07_appraisalProposalWorkflow` & `test08_sellerCanAcceptProposal` |
| **A2** | Kiểm soát đơn vận chuyển Inbound (Premium) | Cho phép nhập mã vận đơn khi chưa xác nhận phí dịch vụ | **Bắt buộc `feePolicyStatus == PAID`**. Chặn toàn bộ khi chưa thanh toán (`400 Bad Request`). Enforce tính lũy kế (idempotency) và ngăn trùng lặp warehouse receiving task. | `ConsignmentIntegrationTest.test13_registerInboundShipment_requiresPaidServiceFee` |
| **A3** | Endpoint xác nhận thu phí dịch vụ Ký gửi | Chưa có endpoint phân quyền chuyên trách nhóm Tài chính (`FINANCE`) | Tạo mới `POST /api/v1/staff/finance/consignment-requests/{id}/fee-payment`. Bắt buộc phân quyền `FINANCE`, ghi chú thanh toán $\ge 5$ ký tự, ngăn chặn duplicate payment (`409 Conflict`). | `ConsignmentIntegrationTest.test12_financeRecordFeePayment_successAndIdempotency` |
| **A4** | Điều kiện Đủ điều kiện Lên lịch Đấu giá | Chỉ kiểm tra cờ nhị phân lỏng lẻo | `checkSchedulingEligibility()` đối chiếu dữ liệu vật lý độc lập: Product Moderation = `APPROVED`, Giá khởi điểm > 0, Giá bảo lưu $\ge$ Giá khởi điểm, không nằm trong Discrepancy Hold (`ON_HOLD`), Biên bản bàn giao kho `COMPLETED` với Premium. | `ConsignmentIntegrationTest.test14_checkSchedulingEligibility_discrepancyBlocks` |
| **A5** | Phân quyền chi tiết Nhóm Nghiệp vụ Staff (RBAC) | Phân quyền chung `STAFF` mà không tách nhóm | Phân lập rõ `AUCTION` (Thẩm định/Biên tập), `OPERATIONS` (Kho bãi/Inbound), `FINANCE` (Thu phí). Có negative test 403 Forbidden đầy đủ. | `ConsignmentIntegrationTest.test12` & `test13` |

---

## 2. CHI TIẾT TRIỂN KHAI VÀ GIA CỐ CODE

### A1. Tiền cọc đấu giá (10% Starting Price)
- File sửa: `ConsignmentServiceImpl.java`
- Công thức: `requiredDeposit = startingPrice.multiply(BigDecimal.valueOf(0.10))`
- Giá trị này được lưu vào `appraisal_proposals.required_deposit` nhằm thông tin minh bạch cho Seller về mức cọc tối thiểu mà Buyer phải khóa khi tham gia phiên đấu giá tương lai.
- **Khẳng định:** Không có bất kỳ giao dịch ví (`wallet_transactions`) hay phong tỏa số dư nào diễn ra ở giai đoạn này.

### A2. Chặn đơn vận chuyển Inbound Premium khi chưa đóng phí
- File sửa: `ConsignmentServiceImpl.java` (`registerInboundShipment`)
```java
if (cr.getServiceType() == ConsignmentServiceType.PREMIUM) {
    if (!"PAID".equalsIgnoreCase(cr.getFeePolicyStatus())) {
        throw new BusinessRuleException(
            "Phí dịch vụ ký gửi Premium chưa được thanh toán (trạng thái: " 
            + cr.getFeePolicyStatus() + "). Không thể tạo đơn vận chuyển gửi hàng vào kho."
        );
    }
}
```
- Ngăn chặn triệt để tình trạng hàng tới kho nhưng người bán chưa đóng phí giám định/lưu kho.

### A3. Endpoint Thu phí Dịch vụ Ký gửi (`FINANCE`)
- File: `StaffFinanceController.java` & `ConsignmentServiceImpl.java` (`recordServiceFeePayment`)
- Route: `POST /api/v1/staff/finance/consignment-requests/{id}/fee-payment`
- Quyền: `PreAuthorize("hasRole('STAFF')")` và kiểm tra `staffGroupMembershipRepository.existsByUserIdAndStaffGroup(staffId, StaffGroup.FINANCE)`.
- Ràng buộc:
  - Ghi chú đối soát ngân hàng / cổng thanh toán `referenceNote >= 5` ký tự.
  - Nếu đã `PAID` $\rightarrow$ ném `BusinessRuleException` ("Phí dịch vụ của hồ sơ ký gửi này đã được ghi nhận thanh toán trước đó.") tương ứng mã HTTP 409 Conflict.

### A4. Điều kiện Lên lịch Đấu giá Độc lập
- Phương thức `checkSchedulingEligibility(UUID requestId)` xác thực:
  1. Yêu cầu ký gửi không ở trạng thái hủy/rút hàng (`CANCELLED`, `WITHDRAWN`).
  2. Sản phẩm gắn kèm được kiểm duyệt thành công (`product.getModeration() == ProductModeration.APPROVED`).
  3. Có đề xuất thẩm định được Seller chấp thuận (`ACCEPTED`).
  4. Giá khởi điểm > 0, Giá bảo lưu $\ge$ Giá khởi điểm.
  5. Đối với ký gửi **PREMIUM**:
     - Phải có biên bản nhập kho (`WarehouseReceipt`).
     - Trạng thái biên bản kho phải là `COMPLETED`.
     - Không có cờ bất thường hoặc `receiptStatus == ON_HOLD` (chặn khi có lệch lạc hiện vật so với mô tả).

---

## 3. KẾT QUẢ KIỂM THỬ TỰ ĐỘNG

Bộ kiểm thử `ConsignmentIntegrationTest.java` đã được bổ sung 3 test case gia cố chuyên sâu:
1. `test12_financeRecordFeePayment_successAndIdempotency`: Kiểm tra thu phí thành công, chặn duplicate (409 Conflict), chặn nhân viên không thuộc nhóm FINANCE (403 Forbidden).
2. `test13_registerInboundShipment_requiresPaidServiceFee`: Kiểm tra chặn tạo đơn gửi kho khi phí chưa đóng, và chấp thuận khi phí đã PAID.
3. `test14_checkSchedulingEligibility_discrepancyBlocks`: Kiểm tra hồ sơ có sai lệch hiện vật (ON_HOLD) bị chặn lên lịch đấu giá.

**Kết quả chạy Maven:**
```
[INFO] Running com.nexus.backend.consignment.ConsignmentIntegrationTest
[INFO] Tests run: 14, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 36.57 s -- in com.nexus.backend.consignment.ConsignmentIntegrationTest
[INFO] BUILD SUCCESS
```
Toàn bộ 14 bài kiểm thử tích hợp của mô-đun Ký gửi Sprint C đều đạt 100%.
