# ĐẶC TẢ VẬN CHUYỂN GHN & QUẢN TRỊ SLA (SPRINT E — GHN SHIPPING)

**Dự án:** Nexus-Personal-Lab (Akatsuki Platform v0.6)  
**Phân hệ:** Shipping, Logistics & Fulfillment State Machine  
**Tài liệu chuẩn:** Akatsuki Business Specification v0.6  

---

## 1. PHÂN ĐỊNH TRÁCH NHIỆM ĐÓNG GÓI & BÀN GIAO (FULFILLMENT ACTORS)

Akatsuki phân định rõ ràng giữa hai mô hình vận hành:
1. **Đơn hàng Bán trực tiếp (FIXED) & Đấu giá trực tuyến (ONLINE_AUCTION):**
   - **Người bán (`SELLER`):** Tự đóng gói hiện vật và tự tay bàn giao cho bưu tá GHN hoặc mang ra bưu cục GHN.
   - Nhân viên vận hành không can thiệp vào khâu đóng gói của người bán.
2. **Đơn hàng Đấu giá cao cấp (PREMIUM_AUCTION):**
   - Hiện vật đang được lưu ký an toàn tại Kho Akatsuki Operations.
   - **Nhân viên Vận hành (`OPERATIONS`):** Chịu trách nhiệm xuất kho, niêm phong tem chứng nhận Akatsuki, đóng gói quy chuẩn bảo quản đồ cổ/trang sức, và bàn giao trực tiếp cho GHN.

---

## 2. STATE MACHINE VẬN CHUYỂN GHN

```
SHIPMENT_REQUESTED 
       ↓
  LABEL_CREATED (Tạo mã vận đơn GHN thành công)
       ↓
 PICKUP_PENDING (Chờ bưu tá GHN đến lấy hàng)
       ↓
   HANDED_OVER  (Bưu tá GHN quét mã vạch nhận hàng thực tế)
       ↓
   IN_TRANSIT   (Đang trung chuyển trên mạng lưới GHN)
       ↓
   DELIVERED    (Phát hàng thành công cho Người mua)
       ↓ (Nếu giao thất bại hoặc có sự cố)
DELIVERY_FAILED / RETURNING → RETURNED
```

---

## 3. QUẢN TRỊ SLA BÀN GIAO & CẢNH BÁO (`BR-SHIP-01`)

### Quy tắc then chốt: `Label Created != Handed Over`
- Thao tác bấm "Tạo vận đơn" (`createShippingLabel`) chỉ tạo nhãn in và mã theo dõi (`tracking_code`), **hoàn toàn chưa được tính là đã bàn giao hàng**.
- Trạng thái bàn giao (`HANDED_OVER`) **chỉ được công nhận duy nhất khi hệ thống nhận được sự kiện quét mã vạch đầu tiên từ bưu tá GHN** (`processCarrierEvent`).

### Mốc thời gian SLA bàn giao
- **Thời hạn tối đa (Max SLA):** 72 giờ (3 ngày) kể từ thời điểm tạo nhãn vận đơn.
- **Cảnh báo sớm (Warning SLA):** 48 giờ (2 ngày) nếu GHN chưa quét nhận kiện hàng.
- **Xử lý vi phạm SLA (> 72h):**
  - Hệ thống tự động kích hoạt cờ vi phạm: `shipment.is_sla_breached = TRUE` và `order.is_sla_breached = TRUE`.
  - Khi bưu tá quét nhận thực tế sau mốc 72h, hệ thống vẫn ghi nhận thời điểm bàn giao nhưng giữ nguyên cờ vi phạm để đánh giá trừ điểm uy tín người bán hoặc nhắc nhở kỷ luật đối với nhân viên kho Operations.
