# AKATSUKI v0.6 — KIẾN TRÚC PHÂN QUYỀN VÀ QUẢN LÝ TASK (ACTOR & PERMISSION ARCHITECTURE)

**Dự án**: Nexus-Personal-Lab (Akatsuki v0.6)  
**Phiên bản tài liệu**: 1.0 (Ban hành ngày 11/11/2026)  
**Căn cứ chuẩn hóa**:
- `Akatsuki_Dac_ta_Nghiep_vu_Tong_hop_v0.6_2026-11-07.docx` (Mục 01, 02, 03, 05)
- `main_flows_business_rules_catalog (1).md` (Nhóm 3: BR-STA-01 đến BR-STA-03, BR-TSK-01, BR-TSK-02)

---

## 1. MÔ HÌNH VAI TRÒ TRUY CẬP HỆ THỐNG (ACCESS ROLE HIERARCHY)

Hệ thống Akatsuki v0.6 duy trì **4 Role truy cập chính** và 1 trạng thái khách:

```
                  ┌───────────────────────────────┐
                  │    GUEST (Khách vãng lai)     │
                  │  (Chỉ đọc nội dung công khai) │
                  └──────────────┬────────────────┘
                                 │ Đăng ký + Xác minh OTP
                                 ▼
                  ┌───────────────────────────────┐
                  │      BUYER (Người mua)        │
                  │ (Mua hàng, Bidding, Ví cá nhân│
                  └──────────────┬────────────────┘
                                 │ Hoàn thành định danh KYC
                                 ▼
                  ┌───────────────────────────────┐
                  │      SELLER (Người bán)       │
                  │  (Mang song song quyền BUYER; │
                  │   Quản lý 2 kho hàng độc lập) │
                  └───────────────────────────────┘
                                 
      ┌───────────────────────────┴───────────────────────────┐
      │                                                       │
      ▼                                                       ▼
┌───────────────────────────────────┐       ┌───────────────────────────────────┐
│     STAFF (Nhân viên vận hành)    │       │     ADMIN (Quản trị viên tối cao) │
│  (Chia thành 5 nhóm chuyên môn;   │       │  (Quản trị tài khoản, cấp quyền,  │
│   Bị CHẶN giao dịch thương mại)   │       │   quản lý danh mục, audit toàn sàn│
└───────────────────────────────────┘       └───────────────────────────────────┘
```

---

## 2. CƠ CẤU 5 NHÓM CHUYÊN MÔN CỦA STAFF (5 STAFF PERMISSION GROUPS)

Theo quy định bắt buộc **BR-STA-01** và **V06-STA-01**, tài khoản `STAFF` **tuyệt đối không được cấp toàn quyền chung**, mà phải được gán vào một hoặc nhiều trong **5 Nhóm chuyên môn** sau:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        CƠ CẤU 5 NHÓM CHUYÊN MÔN STAFF AKATSUKI                         │
├───────────────────┬───────────────────────────────────┬────────────────────────────────┤
│ Nhóm chuyên môn   │ Trách nhiệm nghiệp vụ chính       │ Giới hạn hệ thống bắt buộc     │
├───────────────────┼───────────────────────────────────┼────────────────────────────────┤
│ 1. SUPPORT        │ CSKH, tiếp nhận ticket, thu thập  │ KHÔNG duyệt sản phẩm,          │
│    (Chăm sóc KH)  │ chứng cứ khiếu nại, chuyển cấp.   │ KHÔNG sửa bid, KHÔNG hoàn tiền.│
├───────────────────┼───────────────────────────────────┼────────────────────────────────┤
│ 2. REVIEW         │ Kiểm duyệt hồ sơ Seller, sản phẩm │ KHÔNG định giá cuối,           │
│    (Kiểm duyệt)   │ Kho bán trực tiếp, Kho ký gửi.    │ KHÔNG xuất kho vật lý.         │
├───────────────────┼───────────────────────────────────┼────────────────────────────────┤
│ 3. AUCTION        │ Ký gửi Online/Premium, thẩm định, │ KHÔNG tự nhận hàng vật lý,     │
│    (Đấu giá)      │ đề xuất giá/phí, chụp ảnh studio. │ KHÔNG sửa lịch sử bid/winner.  │
├───────────────────┼───────────────────────────────────┼────────────────────────────────┤
│ 4. OPERATIONS     │ Nhập/xuất kho Akatsuki, kiểm kê,  │ KHÔNG tự tạo đơn thành công,   │
│    (Kho vận)      │ đóng gói, tạo vận đơn GHN.        │ KHÔNG duyệt Payout/Refund.     │
├───────────────────┼───────────────────────────────────┼────────────────────────────────┤
│ 5. FINANCE        │ Đối soát VNPAY/COD, quản lý cọc,  │ KHÔNG sửa kết quả đấu giá,     │
│    (Tài chính)    │ lập bản ghi Refund và Payout.     │ KHÔNG sửa biên bản bàn giao GHN│
└───────────────────┴───────────────────────────────────┴────────────────────────────────┘
```

---

## 3. MÔ HÌNH PHÂN QUYỀN ĐA LỚP (MULTI-LAYER RBAC ARCHITECTURE)

Hệ thống áp dụng mô hình phân quyền 4 cấp độ:

$$\text{ROLE} \longrightarrow \text{PERMISSION GROUP} \longrightarrow \text{ACTION PERMISSION} \longrightarrow \text{RESOURCE SCOPE \& ASSIGNMENT}$$

### 3.1. Danh mục Quyền hành động chi tiết (Action Permissions Catalog)

| Nhóm chuyên môn | Mã quyền (Action Permission) | Mô tả hành động được phép thực hiện |
|---|---|---|
| **SUPPORT** | `SUPPORT_TICKET_VIEW` | Xem danh sách và chi tiết các yêu cầu hỗ trợ khách hàng. |
| | `SUPPORT_TICKET_CLAIM` | Nhận xử lý ticket từ hàng đợi hỗ trợ chung. |
| | `SUPPORT_TICKET_ESCALATE` | Chuyển vụ việc khiếu nại vượt thẩm quyền lên Admin hoặc bộ phận liên quan. |
| **REVIEW** | `SELLER_REVIEW_APPROVE` | Phê duyệt hồ sơ định danh KYC của Seller. |
| | `SELLER_REVIEW_REJECT` | Từ chối hoặc yêu cầu bổ sung hồ sơ định danh KYC. |
| | `PRODUCT_REVIEW_APPROVE` | Phê duyệt sản phẩm đăng bán (Kho Bày Bán hoặc Kho Ký Gửi). |
| | `PRODUCT_REVIEW_REJECT` | Từ chối duyệt sản phẩm kèm lý do chi tiết. |
| | `PRODUCT_REVISION_REVIEW` | Thẩm định các phiên bản chỉnh sửa sản phẩm (`product_revisions`). |
| **AUCTION** | `CONSIGNMENT_APPRAISE` | Thẩm định giá thị trường, lập đề xuất giá phiên (Starting/Reserve/BuyNow). |
| | `PREMIUM_CONTENT_EDIT` | Chụp ảnh studio chuyên nghiệp và biên tập mô tả vật phẩm Premium. |
| | `AUCTION_SCHEDULE_MANAGE` | Thiết lập thông số phiên và lên lịch phát hành (`SCHEDULED`). |
| | `AUCTION_CANCEL` | Hủy phiên đấu giá vi phạm quy định (Lưu bắt buộc lý do và bằng chứng). |
| **OPERATIONS** | `WAREHOUSE_RECEIVE` | Tiếp nhận hàng vật lý Premium, kiểm tra tình trạng, lập `warehouse_receipts`. |
| | `WAREHOUSE_RELEASE_TO_BUYER` | Đóng gói và xuất kho vật phẩm giao Buyer sau khi có xác nhận thanh toán đủ. |
| | `WAREHOUSE_RELEASE_TO_SELLER` | Đóng gói và xuất trả vật phẩm cho Seller khi kết thúc/hủy dịch vụ hợp lệ. |
| | `WAREHOUSE_RETURN_RECEIVE` | Tiếp nhận kiện hàng Buyer hoàn trả, đối chiếu ngoại quan và lập biên bản. |
| | `SHIPMENT_CREATE` | Tạo mã vận đơn và bàn giao hàng vật lý cho đơn vị vận chuyển GHN. |
| **FINANCE** | `PAYMENT_RECONCILE` | Đối soát giao dịch thanh toán trực tuyến VNPAY và đối soát tiền thu hộ COD. |
| | `DEPOSIT_MANAGE` | Xử lý hoàn cọc người thua hoặc tịch thu/phân bổ cọc khi Winner bùng thanh toán. |
| | `REFUND_EXECUTE` | Lập và thực hiện bản ghi hoàn tiền (`refund_records`) theo phán quyết hợp lệ. |
| | `PAYOUT_VIEW` | Xem danh sách các khoản giải ngân đang tạm giữ 7 ngày (`HOLDING_7_DAYS`). |
| | `PAYOUT_APPROVE` | Phê duyệt giải ngân tiền bán hàng cho Seller sau 7 ngày không khiếu nại. |
| | `PAYOUT_EXECUTE` | Thực thi lệnh chuyển khoản giải ngân (mô phỏng trong môi trường Sandbox). |
| **ADMIN & CHUNG** | `STAFF_TASK_REASSIGN` | Thu hồi và chuyển giao task giữa các nhân viên trong nhóm chuyên môn. |
| | `STAFF_PERMISSION_MANAGE` | Cấp hoặc thu hồi nhóm quyền chuyên môn đối với tài khoản nhân viên. |
| | `AUDIT_LOG_VIEW` | Tra cứu toàn bộ lịch sử tác nghiệp bất biến trên hệ thống. |
| | `DISPUTE_RESOLVE` | Ra phán quyết giải quyết tranh chấp hợp đồng giữa Buyer và Seller. |

---

## 4. NỀN TẢNG HÀNG ĐỢI CHUNG VÀ CƠ CHẾ TASK LEASE (SHARED TASK QUEUE)

### 4.1. Vòng đời Trạng thái Nhiệm vụ (Task Lifecycle State Machine)

```
       ┌────────────────────────┐
       │   PENDING (Chờ nhận)   │◄───────────────────────┐
       └───────────┬────────────┘                        │
                   │ Staff bấm "Nhận việc" (Claim)       │
                   ▼                                     │
       ┌────────────────────────┐                        │
       │ IN_PROGRESS (Đang làm) │                        │
       └─────┬─────────────┬────┘                        │
             │             │                             │
    Submit   │             │ Release (Trả task)          │
    quyết    │             └─────────────────────────────┤
    định     │             │                             │
    hợp lệ   │             │ Hết hạn Lease (Timeout 2h)  │
             │             └──────────────► ┌────────────┴───────────┐
             │                              │  EXPIRED / REASSIGNED  │
             │                              └────────────────────────┘
             ▼
       ┌────────────────────────┐
       │  COMPLETED (Hoàn tất)  │
       └────────────────────────┘
```

### 4.2. Các quy tắc cốt lõi về Hàng đợi và Khóa nhiệm vụ (Task Lease Rules)

1. **Chống nhận trùng đồng thời (Double-Claim Prevention)**:
   - Một task tại một thời điểm **chỉ có duy nhất 1 primary assignee**.
   - Thực thi tại tầng Cơ sở dữ liệu bằng cơ chế **Optimistic Locking** (cột `version`) kết hợp điều kiện cập nhật nguyên tử:
     ```sql
     UPDATE staff_tasks 
     SET assigned_to = :userId, status = 'IN_PROGRESS', 
         claimed_at = CURRENT_TIMESTAMP, 
         lease_expires_at = CURRENT_TIMESTAMP + (:leaseMinutes * INTERVAL '1 minute'),
         version = version + 1
     WHERE id = :taskId AND status = 'PENDING' AND version = :currentVersion;
     ```
   - Nếu có 2 nhân viên bấm nhận cùng lúc, chỉ 1 giao dịch thành công; nhân viên còn lại nhận thông báo *"Nhiệm vụ đã được tiếp nhận bởi người khác"*.
2. **Kiểm tra Quyền hạn & Năng lực tiếp nhận**:
   - Nhân viên chỉ có thể claim task nếu sở hữu nhóm quyền tương ứng (`permission_group`).
   - Cấu hình kiểm tra giới hạn: Mỗi nhân viên tại một thời điểm chỉ được giữ tối đa số lượng task `IN_PROGRESS` cho phép (Mặc định cấu hình `max_concurrent_tasks = 1` [ĐỀ XUẤT]).
3. **Cơ chế Hết hạn Quyền xử lý (Lease Timeout)**:
   - Thời gian giữ quyền xử lý mặc định là **120 phút (2 giờ)** (`lease_duration_minutes = 120`).
   - Khi `lease_expires_at < CURRENT_TIMESTAMP`:
     - Task chuyển sang trạng thái hết hạn hoặc sẵn sàng để đưa trở lại hàng đợi `PENDING`.
     - **Chặn tuyệt đối** nhân viên cũ submit quyết định quá hạn để tránh ghi đè kết quả của người xử lý tiếp theo.
     - Dữ liệu bản nháp của nhân viên cũ được bảo lưu cảnh báo, không xóa dữ liệu.
4. **Không tự động phán quyết khi hết hạn**:
   - Hệ thống **tuyệt đối không tự động duyệt hoặc từ chối** hồ sơ chỉ vì task hết hạn; mọi quyết định nghiệp vụ bắt buộc phải do nhân viên hợp lệ ký duyệt kèm lý do và bằng chứng.
5. **Lưu vết Lịch sử Chuyển giao (Traceability & Task History)**:
   - Mọi hành động `CLAIM`, `RELEASE`, `EXPIRE`, `REASSIGN`, `COMPLETE` đều được ghi nhận tự động vào bảng `task_assignment_history` kèm thời gian, người thực hiện và lý do.
