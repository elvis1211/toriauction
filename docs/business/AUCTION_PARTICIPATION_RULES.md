# QUY CHẾ THAM GIA ĐẤU GIÁ TRỰC TUYẾN AKATSUKI
## AKATSUKI AUCTION PARTICIPATION RULES — VERSION 1.0

- **Mã Quy chế:** `POLICY-AUCTION-RULES-V1.0`
- **Ngày ban hành:** 2026-11-12
- **Trạng thái:** `OFFICIALLY_APPROVED` (Đã phê duyệt chính thức)
- **Áp dụng:** Toàn bộ các phiên đấu giá trực tuyến trên sàn Akatsuki.

---

## 1. ĐIỀU KIỆN TƯ CÁCH THAM GIA (ELIGIBILITY)

1. **Tài khoản Hợp lệ:** Chỉ các tài khoản Người mua (`BUYER`) đã kích hoạt và có điểm uy tín mua hàng từ 50 điểm trở lên (`buyer_score >= 50`) mới đủ điều kiện tham gia đấu giá.
2. **Nghiêm cấm Người bán (Seller Exclusion):** Mọi tài khoản có vai trò Người bán (`SELLER`) tuyệt đối không được phép đặt cọc, đặt giá thầu (Bid) hoặc Mua ngay (Buy Now) trên bất kỳ phiên đấu giá nào của toàn sàn.
3. **Nghiêm cấm Tự đấu giá (Anti-Shill Bidding - `BR-AUC-02`):** Người bán hoặc các bên liên đới không được phép thao túng giá thầu thông qua bất kỳ hình thức tài khoản liên quan nào. Mọi hành vi vi phạm sẽ bị khóa tài khoản vĩnh viễn và chuyển giao cơ quan chức năng theo quy định pháp luật.

---

## 2. QUY CHẾ TIỀN KÝ QUỸ ĐẢM BẢO (AUCTION DEPOSIT - `BR-DEP-01`)

1. **Mức tiền cọc:** Đúng **10% Giá khởi điểm (Starting Price)** của Lot đấu giá.
2. **Thời điểm đặt cọc:** Người mua phải hoàn tất đặt cọc hợp lệ trước khi có thể gửi bước giá thầu đầu tiên hoặc thực hiện lệnh Mua ngay.
3. **Cơ chế khóa tiền:** Số tiền cọc được tạm khóa trong ví cá nhân của Người mua, không thể rút hoặc dùng cho giao dịch khác trong suốt thời gian diễn ra phiên đấu giá.
4. **Hoàn trả tiền cọc:**
   - Trường hợp không thắng đấu giá: Tiền cọc được tự động mở khóa hoàn lại 100% số dư khả dụng ngay sau khi phiên đấu giá kết thúc.
   - Trường hợp phiên bị hủy hoặc không đạt giá sàn (UNSOLD): Toàn bộ người tham gia được hoàn cọc 100%.

---

## 3. BƯỚC GIÁ VÀ QUY TẮC ĐẶT GIÁ THẦU (BID INCREMENT - `BR-BID-01`)

1. **Bước giá tối thiểu (Minimum Bid Increment):** Đúng **5% Giá khởi điểm (Starting Price)**.
2. **Quy tắc làm tròn:**
   - Nếu 5% Starting Price < 10.000 VNĐ: Làm tròn lên bội số của **1.000 VNĐ**.
   - Nếu 5% Starting Price $\ge$ 10.000 VNĐ: Làm tròn lên bội số của **10.000 VNĐ**.
3. **Giá thầu hợp lệ tiếp theo:** Phải lớn hơn hoặc bằng Giá cao nhất hiện tại cộng với Bước giá tối thiểu:  
   $$\text{NextMinBid} = \text{CurrentHighestBid} + \text{MinIncrement}$$
4. **Không hỗ trợ Đấu giá Tự động:** Akatsuki áp dụng đấu giá thủ công minh bạch (Manual Bidding); không hỗ trợ Robot/Auto-bid/Proxy-bid.

---

## 4. CƠ CHẾ CHỐNG BẮN TỈA GIÂY CUỐI (ANTI-SNIPING - `BR-BID-02`)

1. **Cửa sổ kích hoạt:** **10 phút cuối cùng** trước thời điểm kết thúc ban đầu (`originalEndsAt`).
2. **Thời gian gia hạn:** Mỗi khi có một lượt đặt giá thầu hợp lệ xuất hiện trong cửa sổ 10 phút cuối, thời điểm kết thúc của phiên đấu giá sẽ tự động được gia hạn thêm **3 phút** kể từ thời điểm kết thúc hiện tại.
3. **Không áp dụng Soft-close 30 giây:** Quy định cứng là gia hạn thêm 3 phút đầy đủ để bảo vệ quyền trả giá công bằng cho mọi người mua.
4. **Đồng hồ thời gian thực:** Thời gian trên máy chủ Akatsuki (Server Time) là căn cứ duy nhất để xác định tính hợp lệ của lệnh thầu.

---

## 5. GIÁ BẢO LƯU VÀ MUA NGAY (RESERVE PRICE & BUY NOW)

1. **Giá bảo lưu (Reserve Price - `BR-AUC-03`):** Là mức giá tối thiểu bí mật do Người bán và Hội đồng Thẩm định thiết lập. Nếu khi kết thúc phiên, mức giá cao nhất không đạt tới Giá bảo lưu, phiên đấu giá được xác định là **UNSOLD** (Không bán được); giao dịch không diễn ra và toàn bộ tiền cọc được hoàn trả.
2. **Mua ngay (Buy Now - `BR-AUC-01`):** Đối với các Lot có kích hoạt tính năng Mua ngay, Người mua đủ điều kiện (đã đặt cọc) có thể chấp nhận mức giá Mua ngay đã niêm yết. Khi lệnh Mua ngay được xử lý thành công, phiên đấu giá lập tức đóng lại và Người mua đó được xác định là Người thắng cuộc (Winner).

---

## 6. THANH TOÁN VÀ CHẾ TÀI BỎ CỌC (WINNER PAYMENT & DEFAULT - `BR-AUC-04`)

1. **Thời hạn hoàn tất thanh toán:** Người thắng cuộc có thời hạn tối đa **24 giờ** kể từ thời điểm đóng phiên để thanh toán toàn bộ số tiền còn lại (Winning Price trừ đi tiền cọc đã khấu trừ).
2. **Chế tài khi Người thắng cuộc Bỏ cọc (Winner Default):**
   Nếu quá thời hạn 24 giờ mà Người thắng cuộc không hoàn tất thanh toán mà không có lý do bất khả kháng được xác nhận:
   - **Tịch thu 100% tiền cọc.**
   - **Tỉ lệ phân bổ tiền cọc bị tịch thu:**
     - **70%** được chuyển trực tiếp cho Người bán (Seller) để bồi thường thiệt hại lỡ cơ hội kinh doanh.
     - **30%** được giữ lại cho Nền tảng Akatsuki để bù đắp chi phí vận hành và tổ chức phiên đấu giá.
   - **Chế tài uy tín:** Tài khoản Người mua bị trừ **20 điểm uy tín** (`buyer_score -= 20`). Nếu điểm uy tín dưới 50, tài khoản bị đình chỉ quyền tham gia đấu giá vĩnh viễn.
   - **Không chuyển quyền cho người thứ hai:** Akatsuki **tuyệt đối không chuyển quyền mua cho người trả giá thứ hai (No Runner-up Transfer)**. Lot đấu giá sẽ được chuyển về quy trình thẩm định lại để tái niêm yết trong phiên mới.

---

## 7. CAM KẾT MINH BẠCH VÀ BẢO TOÀN DỮ LIỆU
- Toàn bộ lịch sử đặt thầu được mã hóa, ẩn danh một phần tên người mua để bảo vệ quyền riêng tư, nhưng lưu vết kiểm toán bất biến (Immutable Audit Trail) trên cơ sở dữ liệu.
- Người mua phải xác nhận đã đọc và đồng ý với Quy chế này trước khi nộp khoản tiền cọc đầu tiên.
