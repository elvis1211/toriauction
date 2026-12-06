# AKATSUKI v0.6 — CƠ CHẾ PHÂN PHIÊN BẢN ĐỀ XUẤT ĐỊNH GIÁ ĐẤU GIÁ
## APPRAISAL PROPOSAL VERSIONING & SELLER CONSENT SPECIFICATION

**Dự án:** `Nexus-Personal-Lab`  
**Chuẩn nghiệp vụ:** Akatsuki Business Specification v0.6 (`BR-APP-01`, `BR-APP-02`, `BR-APP-03`, `Flow 2/3`)  
**Actor tham gia:** Chuyên viên AUCTION STAFF (Người tạo đề xuất) & SELLER (Người xem xét & chấp thuận)  

---

## 1. NGUYÊN TẮC CỐT LÕI

1. **Người bán KHÔNG ĐƯỢC tự ý quyết định Starting Price hay Reserve Price chính thức:**
   - Trong form đăng ký ký gửi, Seller chỉ nhập *"Giá kỳ vọng của Người bán (chỉ mang tính tham khảo)"*.
   - Mức giá chính thức mở thầu và giá sàn bảo lưu phải do chuyên viên có chứng chỉ chuyên môn thuộc nhóm **AUCTION** thẩm định và đề xuất.
2. **Tiền cọc đấu giá được chốt cố định: 10% Starting Price [CHỐT]:**
   - Khoản tiền cọc yêu cầu đối với người tham gia đấu giá được tính tự động:
     $$\text{Deposit} = \text{Starting Price} \times 10\%$$
   - Không áp dụng biên độ 10–20% làm chính sách chung.
3. **Mối quan hệ logic bắt buộc giữa các mức giá:**
   $$\text{Starting Price} \le \text{Reserve Price} \le \text{Market Valuation} < \text{Buy Now Price (nếu có)}$$
4. **Tính bất biến của lịch sử phiên bản (Proposal Versioning):**
   - Mỗi đề xuất mới được gắn version number tự tăng: v1, v2, v3...
   - Khi chuyên viên submit phiên bản mới, phiên bản `SUBMITTED` trước đó tự động chuyển sang trạng thái `SUPERSEDED`.
   - Người bán chỉ có thể phản hồi (`ACCEPT` hoặc `REJECT`) trên **phiên bản mới nhất đang ở trạng thái `SUBMITTED`**.
   - Tuyệt đối không cho phép chấp thuận lại một phiên bản cũ đã bị `SUPERSEDED` hoặc `REJECTED`.

---

## 2. QUY TRÌNH TƯƠNG TÁC GIỮA AUCTION STAFF VÀ SELLER

```mermaid
sequenceDiagram
    autonumber
    actor S as Seller
    participant BE as Nexus Backend
    actor A as Auction Staff

    S->>BE: POST /seller/products/{id}/consignment-request (ONLINE/PREMIUM)
    BE->>A: Tạo task ONLINE_APPRAISAL / PREMIUM_APPRAISAL trong hàng đợi
    A->>BE: POST /staff/auction/consignment-requests/{id}/proposals (Proposal v1)
    BE-->>S: Trạng thái chuyển PROPOSAL_PENDING
    
    alt Seller đồng ý với đề xuất v1
        S->>BE: POST /seller/consignment-requests/{id}/proposals/{p1}/accept
        BE-->>S: Proposal v1 chuyển ACCEPTED, Hồ sơ chuyển PROPOSAL_ACCEPTED
    else Seller muốn điều chỉnh giá
        S->>BE: POST /seller/consignment-requests/{id}/proposals/{p1}/reject (Feedback >= 10 ký tự)
        BE-->>A: Proposal v1 chuyển REJECTED, sinh lại Task thẩm định phiên bản kế tiếp
        A->>BE: POST /staff/auction/consignment-requests/{id}/proposals (Proposal v2)
        BE-->>S: Proposal v2 SUBMITTED (v1 giữ nguyên REJECTED)
        S->>BE: POST /seller/consignment-requests/{id}/proposals/{p2}/accept
        BE-->>S: Proposal v2 ACCEPTED
    end
```

---

## 3. CẤU TRÚC DỮ LIỆU ĐỀ XUẤT THẨM ĐỊNH (PROPOSAL DTO)

```json
{
  "id": "prop-uuid-v1",
  "consignmentRequestId": "cr-uuid-01",
  "versionNumber": 1,
  "status": "SUBMITTED",
  "marketValuation": 50000000,
  "startingPrice": 30000000,
  "reservePrice": 40000000,
  "buyNowPrice": 60000000,
  "serviceFee": 0,
  "requiredDeposit": 3000000,
  "appraiserId": "usr-staff-auction-01",
  "appraiserNotes": "Hiện trạng nguyên bản, giấy tờ nguồn gốc đầy đủ",
  "sellerFeedback": null,
  "createdAt": "2026-11-11T13:00:00Z",
  "respondedAt": null
}
```

---

## 4. QUY TẮC PHẢN HỒI TỪ NGƯỜI BÁN (SELLER FEEDBACK VALIDATION)

- **Trường hợp Chấp thuận (`accept = true`):**
  - Không cần nhập lý do.
  - Đánh dấu `respondedAt = Instant.now()`.
  - Khóa vĩnh viễn đề xuất ở trạng thái `ACCEPTED`.
  - Chuyển `feePolicyStatus = "PENDING_POLICY"` (chờ thanh toán phí dịch vụ ký gửi).
- **Trường hợp Yêu cầu điều chỉnh (`accept = false`):**
  - **Bắt buộc nhập lý do có độ dài tối thiểu 10 ký tự** (`@Size(min = 10)`).
  - Không chấp nhận lý do bỏ trống hoặc chỉ có dấu chấm / ký tự rác.
  - Đề xuất cũ chuyển `REJECTED`.
  - Sinh lại Task ưu tiên cao (Priority = 2) cho chuyên viên AUCTION trong Shared Task Queue để tiến hành thẩm định phiên bản tiếp theo.
