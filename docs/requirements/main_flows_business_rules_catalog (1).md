# AKATSUKI — MAIN FLOWS & BẢNG QUY TẮC NGHIỆP VỤ (BR)
*Tổng hợp chuẩn hóa từ Đặc tả nghiệp vụ v0.6 (07/11/2026)*

---

# PHẦN 1: CÁC LUỒNG NGHIỆP VỤ CHÍNH (MAIN FLOWS)

---

## Flow 1: Bán hàng trực tiếp giá cố định (Fixed-Price Direct Sale)

```
[Seller Thêm Item vào Kho Bày Bán]
       │
       ▼
[Review Staff Duyệt Sản Phẩm] ──(Không đạt yêu cầu)──> [Seller sửa và gửi lại]
       │ (Phê duyệt: xác nhận vào Kho Bày Bán của Seller)
       ▼
[Seller Niêm Yết Bán Trực Tiếp] ──> [Buyer Đặt Hàng & Checkout]
       ├── [VNPAY Sandbox]: Giữ tồn kho 15 phút ──> Thanh toán thành công
       └── [COD qua GHN]: Giữ tồn kho đơn hàng ──> Trạng thái Chờ xác nhận
       │
       ▼
[Seller Xác Nhận Đơn Hàng]
       ├── Seller chủ động Xác nhận trong vòng 30 phút
       └── Sau 30 phút không phản hồi ──> [Hệ thống Auto-Confirm]
       │
       ▼
[Fulfillment & Giao Hàng]
       ├── SLA: Cảnh báo sau 48h, tối đa 72h GHN phải quét nhận thực tế
       └── GHN Giao hàng thành công (DELIVERED)
       │
       ▼
[Thời Gian Chờ Khiếu Nại (7 Ngày)]
       ├── Có Khiếu nại/Return hợp lệ ──> [Tạm dừng giải ngân (HOLD Payout)]
       └── Hết 7 ngày không tranh chấp ──> [Finance Đối soát phí & Giải ngân (Settled)]
               └── [ĐỀ XUẤT] Phí giao dịch Seller: 6% giá trị đơn hàng + 3.000đ/đơn phí hạ tầng cố định.
```

---

## Flow 2: Ký gửi đấu giá Online (Seller tự giữ hàng)

```
── GIAI ĐOẠN I: TẠO VÀ DUYỆT SẢN PHẨM VÀO KHO KÝ GỬI SELLER (TIỀN ĐIỀU KIỆN) ──
1. [Seller] Thêm sản phẩm vào Kho Ký Gửi của Seller: tải ảnh, nhập tên, chọn danh mục, số lượng, mô tả và tình trạng (condition) bắt buộc; Brand/Serial là tùy chọn.
2. [Review Staff] Nhận yêu cầu từ Shared Queue REVIEW, kiểm tra tính hợp lệ và hình ảnh:
   ├── Không đạt yêu cầu ──> Gửi phản hồi; Seller chỉnh sửa và gửi lại để REVIEW duyệt.
   └── Phê duyệt ──> Sản phẩm được ghi nhận vào Kho Ký Gửi logic của Seller.
   * [Guard]: Sản phẩm chưa được REVIEW duyệt KHÔNG thể tạo yêu cầu dịch vụ đấu giá.

── GIAI ĐOẠN II: ĐĂNG KÝ DỊCH VỤ ĐẤU GIÁ ONLINE & THẨM ĐỊNH ──
3. [Seller] Chọn sản phẩm ĐÃ ĐƯỢC DUYỆT từ Kho Ký Gửi, chọn hình thức "Online" và gửi YÊU CẦU DỊCH VỤ KÝ GỬI đến Shared Queue của AUCTION Staff (không tạo lại hồ sơ sản phẩm, không duyệt qua REVIEW lần nữa).
4. [Auction Staff] Nhận yêu cầu dịch vụ từ Queue AUCTION, thẩm định giá trị thị trường cuối dựa trên hồ sơ/ảnh đã duyệt; đề xuất Starting Price, Reserve Price (bắt buộc), Buy Now (tùy chọn) và biểu phí dịch vụ Online tương ứng.
5. [Seller] Xem xét đề xuất giá và phí:
   ├── Chấp nhận ──> Tiếp tục bước 6.
   ├── Yêu cầu xem xét lại Reserve ──> Auction Staff cập nhật phiên bản đề xuất mới.
   └── Rút yêu cầu ──> Kết thúc hồ sơ.

── GIAI ĐOẠN III: THANH TOÁN PHÍ, LÊN LỊCH & ĐẤU GIÁ ──
6. [Seller] Xác nhận và THANH TOÁN TOÀN BỘ phí dịch vụ ký gửi Online (Guard bắt buộc trước khi lên lịch).
7. [Auction Staff] Hoàn thiện cấu hình phiên đấu giá từ dữ liệu sản phẩm đã duyệt và lên lịch (Scheduled).
8. [Hệ thống] Tự động kích hoạt mở phiên khi đến giờ hẹn (Active).
9. [Xử lý kết quả phiên]:
   ├── UNSOLD: Hết giờ không đạt Reserve ──> Seller được đăng ký đấu giá lại cho chính sản phẩm đó mà KHÔNG thu thêm phí dịch vụ ký gửi; Auction Staff thiết lập phiên mới.
   └── BÁN THÀNH CÔNG: Winner thanh toán đủ ──> Seller tự đóng gói và bàn giao GHN theo SLA 48h/72h.
10. [Finance Staff] Sau 7 ngày GHN giao thành công không có khiếu nại, đối soát và giải ngân tiền bán cho Seller (khấu trừ [ĐỀ XUẤT] hoa hồng sàn 6% giá chốt phiên; tách biệt với phí ký gửi đã nộp trước).
```

---

## Flow 3: Ký gửi đấu giá Premium (Akatsuki tiếp nhận & giữ hàng vật lý)

```
── GIAI ĐOẠN I: TẠO VÀ DUYỆT SẢN PHẨM VÀO KHO KÝ GỬI SELLER (TIỀN ĐIỀU KIỆN) ──
1. [Seller] Thêm sản phẩm vào Kho Ký Gửi của Seller: ảnh, tên, danh mục, mô tả, condition bắt buộc.
2. [Review Staff] Tiếp nhận từ Shared Queue REVIEW, kiểm duyệt thông tin & ảnh:
   ├── Không đạt ──> Yêu cầu sửa và gửi lại.
   └── Phê duyệt ──> Sản phẩm sẵn sàng ở Kho Ký Gửi logic của Seller.
   * [Guard]: Việc duyệt này CHƯA đồng nghĩa Akatsuki nhận hàng vật lý hay tạo phiên đấu giá.

── GIAI ĐOẠN II: ĐĂNG KÝ DỊCH VỤ PREMIUM, THẨM ĐỊNH & TRẢ PHÍ ──
3. [Seller] Chọn sản phẩm ĐÃ DUYỆT trong Kho Ký Gửi, chọn dịch vụ "Premium" và gửi YÊU CẦU DỊCH VỤ KÝ GỬI đến Shared Queue của AUCTION Staff (không nộp lại cho Review Staff).
4. [Auction Staff] Trực tiếp thẩm định dựa trên ảnh/dữ liệu đã duyệt; lập một bản đề xuất duy nhất gồm giá thị trường, Starting Price, Reserve Price (bắt buộc), Buy Now (nếu có) và phí dịch vụ Premium (KHÔNG tạo thêm bước thẩm định sơ bộ riêng).
5. [Seller] Xem xét, đồng ý đề xuất và THANH TOÁN TOÀN BỘ phí dịch vụ Premium trước khi chuyển hàng (trường hợp muốn chỉnh giá, Auction Staff cập nhật lại đề xuất).

── GIAI ĐOẠN III: GỬI HÀNG VỀ KHO AKATSUKI & TIẾP NHẬN VẬT LÝ ──
6. [Hệ thống] Ghi nhận thanh toán phí thành công ──> TỰ ĐỘNG tạo ĐƠN GỬI HÀNG VỀ KHO AKATSUKI có mã vận đơn/tracking chung cho Seller và Operations Staff.
7. [Seller] Bàn giao hàng hóa thực tế cho đơn vị vận chuyển theo đơn gửi kho; Operations Staff theo dõi tiến trình hàng về kho.
8. [Operations Staff] Nhận hàng thực tế tại kho Akatsuki:
   ├── Kiểm tra hiện trạng, chụp ảnh đối chiếu và nhấn XÁC NHẬN NHẬN HÀNG trên hệ thống ──> Hàng chính thức ghi nhận vào KHO VẬT LÝ Akatsuki (không yêu cầu Staff gán vị trí thủ công trong MVP).
   └── Nếu phát hiện sai khác nghiêm trọng so với hồ sơ: lập biên bản sai lệch, dừng luồng lên lịch để chờ Seller/Auction Staff thống nhất cách xử lý [CẦN CHỐT].

── GIAI ĐOẠN IV: BIÊN TẬP, LÊN LỊCH & FULFILLMENT ──
9. [Auction Staff] Dùng hàng thực tế để chụp lại bộ ảnh chuyên nghiệp, biên tập lại mô tả/tình trạng chi tiết và hoàn thiện cấu hình phiên đấu giá ──> Lên lịch (Scheduled).
10. [Hệ thống] Tự động mở phiên (Active) khi đến giờ; nếu UNSOLD, Seller được quyền đăng ký đấu giá lại mà không thu thêm phí ký gửi Premium.
11. [Hậu đấu giá & Fulfillment]:
    ├── Winner hoàn tất thanh toán trong 24 giờ ──> Hệ thống tạo lệnh Fulfillment kho.
    └── Operations Staff chuẩn bị hàng, đóng gói, in vận đơn GHN và xuất kho bàn giao giao cho Buyer.
12. [Finance Staff] Sau 7 ngày GHN giao thành công không tranh chấp, đối soát và giải ngân tiền cho Seller (khấu trừ [ĐỀ XUẤT] hoa hồng 6% giá chốt phiên; tách biệt phí Premium đã thanh toán trước đó).
```

*Lưu ý chính sách chuyển tiếp:* Do Seller **thanh toán toàn bộ phí Premium trước khi gửi hàng**, chính sách cũ ("rút sau kiểm tra thực tế nhưng trước khi chốt giá chỉ thu phí kiểm định") không còn phù hợp; các quy tắc xử lý tiền phí khi Seller rút hàng sau thanh toán hoặc xử lý sai khác khi hàng về kho được đánh dấu **[CẦN CHỐT]**.

---

## Flow 4: Đấu giá, Chốt phiên & Xử lý Winner không thanh toán

```
1. [Buyer] Nộp cọc tham gia = 10% Starting Price (chuyển Available sang Locked Balance).
2. [Tham gia trả giá]:
   ├── Manual Bid: Bước giá tối thiểu 5% Starting Price (làm tròn 1k hoặc 10k).
   ├── Anti-sniping: Đặt giá hợp lệ trong 10 phút cuối ──> Tự động cộng thêm 3 phút vào hạn chốt.
   └── Buy Now: Buyer xác nhận mua ngay ──> Đóng phiên tức thì tại mức Buy Now.
3. [Đóng phiên]:
   ├── Không ai bid hoặc Bid cao nhất < Reserve Price ──> [UNSOLD] ──> Hoàn cọc 100% cho mọi người.
   └── Có Winner (Bid cao nhất >= Reserve Price hoặc Buy Now):
       ├── Bidder thua: Hoàn cọc về ví khả dụng ngay.
       └── Winner: Cọc được cấn trừ vào số tiền phải trả; Deadline thanh toán 24 giờ.
4. [Kịch bản Winner sau 24 giờ]:
   ├── Thanh toán đủ trong 24h ──> Kích hoạt luồng Fulfillment (Online: Seller giao / Premium: Kho xuất).
   └── Quá hạn 24h do lỗi Buyer:
       ├── Đóng giao dịch: TRANSACTION_NOT_COMPLETED.
       ├── Tịch thu 100% cọc: Chia 70% bồi thường Seller / 30% nền tảng.
       ├── Phạt Buyer: -20 Điểm uy tín (Reputation).
       └── TUYỆT ĐỐI KHÔNG chuyển quyền mua cho Bidder trả giá thứ hai.
5. [Đối soát doanh thu sau giao dịch đấu giá hoàn tất hợp lệ]:
   └── [ĐỀ XUẤT] Hoa hồng nền tảng = 6% giá bán đấu giá thành công; tách biệt phí dịch vụ ký gửi Online/Premium đã thu trước đó. Không coi phiên UNSOLD hoặc TRANSACTION_NOT_COMPLETED là giao dịch bán thành công để thu hoa hồng này.
```

---

## Flow 5: Đổi trả / Hoàn tiền (Return & Refund) & Giải ngân

```
1. [GHN Giao thành công] ──> Bắt đầu đếm thời gian 7 ngày (168 giờ).
2. [Trong vòng 7 ngày]:
   ├── Không có yêu cầu đổi trả ──> Sau 7 ngày, đơn đủ điều kiện Payout ──> Finance đối soát giải ngân (khấu trừ phí giao dịch/hoa hồng theo chính sách được duyệt; phí ký gửi đã trả được theo dõi riêng).
   └── Buyer nộp Return Request:
       ├── Lý do hợp lệ: Hàng lỗi, sai mô tả nghiêm trọng, bể vỡ khi nhận, thiếu phụ kiện cam kết.
       ├── Lý do bị chặn: Đổi ý, đặt nhầm, không thích.
       └── [HỆ THỐNG HOLD TOÀN BỘ TIỀN THANH TOÁN] (kể cả bước sang ngày thứ 8).
3. [Xử lý khiếu nại]:
   ├── Staff/Admin duyệt chấp thuận yêu cầu.
   ├── Buyer gửi hoàn hàng:
   │   ├── Hàng ký gửi Premium / Hàng kho: Operations nhận hàng hoàn, kiểm tra tình trạng, lập biên bản.
   │   └── Hàng Direct/Online: Seller nhận và xác nhận.
   └── Xác nhận nhận đúng hàng hoàn ──> Finance ghi nhận Refund Record mô phỏng (Sandbox).
```

---

# PHẦN 2: BẢNG QUY TẮC NGHIỆP VỤ (BUSINESS RULES CATALOG)

*Chú thích nhãn hiệu lực:*
- **[CHỐT]**: Baseline chính thức, bắt buộc tuân thủ và viết test.
- **[CHỐT 1 PHẦN]**: Đã chốt nguyên tắc, còn thiếu một số tham số/quy trình phụ.
- **[ĐỀ XUẤT]**: Khuyến nghị kiến trúc/BA, cần cấu hình linh hoạt.
- **[CẦN CHỐT]**: Đang chờ chủ dự án ra quyết định, không được tự ý hardcode.

---

### Nhóm 1: Quản trị Tài khoản & Phân quyền Staff (STA / AUTH)

| Mã BR | Tên quy tắc | Nội dung chi tiết | Trạng thái |
| :--- | :--- | :--- | :---: |
| **BR-AUTH-01** | Xác minh Email | Đăng ký tài khoản bắt buộc xác minh bằng OTP Email mới được kích hoạt các tính năng chính. | **[CHỐT]** |
| **BR-AUTH-02** | OTP 1 lần | Mỗi mã OTP chỉ có hiệu lực dùng 1 lần; cấp mã mới làm vô hiệu hóa mã cũ. | **[CHỐT]** |
| **BR-STA-01** | 4 Role chính | Hệ thống gồm 4 vai trò truy cập chính: BUYER, SELLER, STAFF, ADMIN. | **[CHỐT]** |
| **BR-STA-02** | 5 Nhóm Staff | STAFF chia thành 5 nhóm chuyên môn: CSKH (Support), Kiểm duyệt (Review), Đấu giá (Auction), Vận hành/Kho (Operations), Tài chính (Finance). | **[CHỐT]** |
| **BR-STA-03** | Tách biệt quyền Staff | Phân quyền 3 lớp (Role -> Permission Group -> Permission + Scope). Nhân viên Support không duyệt sản phẩm; Review không định giá; Auction không nhập/xuất kho; Operations không duyệt Payout. | **[CHỐT]** |
| **BR-STA-04** | Bảo vệ dữ liệu nhạy cảm | Staff chỉ xem dữ liệu tác nghiệp được giao; chỉ Admin hoặc Finance được ủy quyền mới xem báo cáo doanh thu toàn sàn. | **[CHỐT]** |
| **BR-STA-05** | Hủy phiên đấu giá | Auction Staff có quyền `AUCTION_CANCEL` được hủy phiên vi phạm; trường hợp ngoại lệ vượt quyền chuyển Admin; bắt buộc lưu lý do, bằng chứng và audit log. | **[CHỐT]** |

---

### Nhóm 2: Quản lý Task & Hàng đợi chung (TASK)

| Mã BR | Tên quy tắc | Nội dung chi tiết | Trạng thái |
| :--- | :--- | :--- | :---: |
| **BR-TASK-01** | 1 Primary Assignee | Một task tại một thời điểm chỉ có duy nhất 1 nhân viên phụ trách chính (chống double-claim qua Database transaction). | **[CHỐT]** |
| **BR-TASK-02** | Task Lease 2 giờ | Quyền xử lý độc quyền (lease) 2 giờ chỉ bắt đầu khi Staff NHẬN XỬ LÝ thành công; chưa nhận task không có countdown lease. Hết hạn thu hồi về queue, backend chặn assignee cũ; SLA của yêu cầu độc lập với lease. | **[CHỐT 1 PHẦN]** |
| **BR-TASK-03** | Giới hạn Task đồng thời | Mặc định mỗi Review Staff chỉ giữ tối đa 1 task ở trạng thái `IN_PROGRESS`. | **[ĐỀ XUẤT]** |
| **BR-TASK-04** | Hàng đợi FIFO | Thứ tự nhận việc ưu tiên hồ sơ nộp trước xử lý trước (First-In, First-Out). | **[ĐỀ XUẤT]** |
| **BR-TASK-05** | Tách task theo giai đoạn | REVIEW duyệt sản phẩm để vào Kho Seller là một task riêng; sau đó Seller chọn hàng đã duyệt và tạo yêu cầu dịch vụ cho AUCTION (không REVIEW lại, không thẩm định sơ bộ). Premium tạo đơn gửi kho sau thanh toán, Operations nhận hàng vật lý; AUCTION thiết lập phiên, Operations xuất kho khi cần. Không khóa cả vòng đời hồ sơ cho một người. | **[CHỐT]** |

---

### Nhóm 3: Danh mục, Sản phẩm & Quản lý Kho (INV / CAT / MOD)

| Mã BR | Tên quy tắc | Nội dung chi tiết | Trạng thái |
| :--- | :--- | :--- | :---: |
| **BR-CAT-01** | 15 Danh mục chuẩn | Áp dụng đúng 15 danh mục cố định do hệ thống quản lý. Seller không được tự tạo mới category. | **[CHỐT]** |
| **BR-INV-01** | Hai kho Seller độc lập | Kho Bày Bán (Direct Sale) và Kho Ký Gửi (Auction) tách biệt độc lập; không cho phép Seller tự chuyển tồn kho qua lại giữa 2 kho. | **[CHỐT]** |
| **BR-INV-02** | Quy định Serial Number | Sản phẩm có nhập Serial Number thì số lượng tồn kho (Quantity) bắt buộc bằng 1. | **[CHỐT]** |
| **BR-INV-03** | Giới hạn ảnh & mô tả | Tối thiểu 3 ảnh, tối đa 10 ảnh, định dạng JPEG/PNG/WebP/TIFF, dung lượng $\le$ 2MB/ảnh. Mô tả hàng bán trực tiếp từ 25 – 250 ký tự. | **[CHỐT]** |
| **BR-INV-04** | Tình trạng hàng ký gửi | Hàng đưa vào kho Ký gửi đấu giá bắt buộc phải có thông tin tình trạng (Condition). | **[CHỐT]** |
| **BR-MOD-01** | Kiểm duyệt đầu vào kho Seller | Mọi sản phẩm mới phải được Review Staff phê duyệt trước khi được xác nhận vào Kho Seller tương ứng. Hàng bán trực tiếp có thể niêm yết theo điều kiện bán; hàng Kho Ký Gửi chưa tự động thành phiên đấu giá hoặc hàng vật lý tại Akatsuki. | **[CHỐT]** |
| **BR-MOD-02** | Hai loại yêu cầu REVIEW | REVIEW xử lý (1) thêm sản phẩm vào từng Kho Seller và (2) sửa thông tin sản phẩm đã duyệt. Kết quả: Phê duyệt hoặc Không đạt yêu cầu (Seller sửa và gửi lại); phiên bản đã duyệt vẫn có hiệu lực trong khi bản sửa chờ duyệt. | **[CHỐT]** |
| **BR-INV-06** | Kho ký gửi trước dịch vụ đấu giá | Luồng Seller thêm vào Kho Ký Gửi và luồng đăng ký dịch vụ Online/Premium hoàn toàn riêng biệt. Chỉ được chọn sản phẩm đã có trạng thái REVIEW phê duyệt trong Kho Ký Gửi để tạo yêu cầu dịch vụ cho AUCTION Staff; không duyệt lại nội dung đầu vào ở bước này. | **[CHỐT]** |
| **BR-INV-05** | Kho vật lý Akatsuki | Kho vật lý Akatsuki tách biệt Kho Ký Gửi logic của Seller; chỉ ghi nhận vật phẩm khi Operations xác nhận đã nhận hàng thực tế trên đơn gửi kho Premium, lưu kiểm tra/biên bản nhận. Không yêu cầu Staff gán vị trí kho thủ công trong luồng MVP này. | **[CHỐT]** |

---

### Nhóm 4: Bán trực tiếp, Giữ hàng & Thanh toán (FP / RES / PAY)

| Mã BR | Tên quy tắc | Nội dung chi tiết | Trạng thái |
| :--- | :--- | :--- | :---: |
| **BR-FP-01** | 30 Phút Seller Xác nhận | Seller có 30 phút để xác nhận hoặc từ chối đơn hàng. Quá 30 phút, hệ thống tự động xác nhận (`confirmed_by = SYSTEM`). | **[CHỐT]** |
| **BR-FP-02** | Phí giao dịch bán trực tiếp | **[CẦN CHỐT]** Thu Seller 6% giá trị đơn hàng bán trực tiếp + 3.000đ phí hạ tầng cố định cho mỗi đơn hàng giao dịch hoàn tất; tách khỏi phí vận chuyển và các phí dịch vụ ký gửi. Căn cứ giá trị đơn hàng (voucher/ship/hoàn trả) và xử lý khi hủy/hoàn tiền cần chốt trước khi hardcode. | **[CẦN CHỐT]** |
| **BR-RES-01** | VNPAY Giữ hàng 15 phút | Khi Buyer checkout VNPAY, hệ thống giữ tồn kho trong 15 phút cố định (TTL = 15m), không gia hạn khi thử lại (retry). | **[CHỐT]** |
| **BR-RES-02** | Thử lại thanh toán | Buyer được thử lại thanh toán trên cùng một Order khi thời gian 15 phút còn hiệu lực kể cả khi Available Stock hiển thị bằng 0. | **[CHỐT]** |
| **BR-PAY-01** | Độc lập Order & Payment | Trạng thái Order và trạng thái Payment độc lập. Đơn COD mới tạo chỉ ở trạng thái `UNPAID`, không được gắn `PAID` khi Seller xác nhận. | **[ĐỀ XUẤT]** |
| **BR-PAY-02** | Hoàn tiền Demo (Sandbox) | Hoàn tiền VNPAY Sandbox được ghi nhận bằng bản ghi `RefundRecord` trong database, không gọi API chuyển tiền ngân hàng thực tế. | **[CHỐT]** |

---

### Nhóm 5: Ký gửi Online, Premium & Biểu phí (CON / APP / FEE)

| Mã BR | Tên quy tắc | Nội dung chi tiết | Trạng thái |
| :--- | :--- | :--- | :---: |
| **BR-CON-01** | Phân định Online vs Premium | Cả hai dịch vụ chỉ nhận sản phẩm đã được REVIEW duyệt vào Kho Ký Gửi Seller. Online: Seller giữ hàng, AUCTION sử dụng thông tin/ảnh hiện có để thẩm định giá và thiết lập phiên. Premium: Seller xác nhận + trả phí, gửi theo đơn tracking tự tạo; Operations xác nhận nhận kho vật lý, AUCTION chụp ảnh/biên tập và thiết lập phiên, Operations fulfillment. | **[CHỐT]** |
| **BR-APP-01** | Không có thẩm định sơ bộ riêng | AUCTION Staff trực tiếp xét yêu cầu dịch vụ và lập đề xuất giá/phí từ sản phẩm đã được REVIEW duyệt; KHÔNG tạo thêm bước Preliminary Valuation hoặc REVIEW lại sản phẩm. Với Premium, Operations kiểm tra hiện trạng khi nhận hàng để đối chiếu và AUCTION hoàn thiện thông tin phiên; sai khác ảnh hưởng điều khoản phải xử lý trước khi lên lịch. | **[CHỐT]** |
| **BR-FEE-01** | Căn cứ tính phí dịch vụ ký gửi | Phí dịch vụ Online/Premium dựa trên phân tầng giá trị thị trường do Auction Staff thẩm định và dùng để đưa ra đề xuất chính thức trước khi Seller thanh toán, không dựa trên Starting/Reserve và không phải hoa hồng 6% giao dịch đấu giá. Khi hàng Premium đến kho có sai khác ảnh hưởng giá trị, xử lý điều chỉnh theo chính sách cần chốt; không tự thu thêm phí. | **[CHỐT 1 PHẦN]** |
| **BR-FEE-02** | Thanh toán phí trước lên lịch | Với CẢ Online và Premium, Seller phải xác nhận đề xuất và thanh toán toàn bộ phí dịch vụ ký gửi thành công trước khi lên lịch (`SCHEDULED`). Riêng Premium, THANH TOÁN thành công là điều kiện để tự động tạo đơn gửi hàng về kho Akatsuki; không yêu cầu gửi hàng trước khi thanh toán. | **[CHỐT]** |
| **BR-CON-02** | Rút/hủy dịch vụ Premium sau khi đã trả phí | Luồng mới thu phí Premium trước khi Seller gửi hàng, nên điều kiện cũ “rút sau kiểm định vật lý nhưng trước khi đồng ý giá cuối chỉ thu phí kiểm định” không còn áp dụng nguyên trạng. Mức hoàn/giữ phí nếu Seller rút sau thanh toán, phí kiểm tra/hoàn vận chuyển (nếu có) phải được thống nhất riêng. | **[CẦN CHỐT]** |
| **BR-CON-03** | Đấu giá lại không thu thêm phí ký gửi | Nếu vật phẩm đã đăng ký dịch vụ Online/Premium nhưng phiên đấu giá không bán được (`UNSOLD`), Akatsuki hỗ trợ lập phiên đấu giá lại cho cùng vật phẩm mà không thu thêm phí dịch vụ ký gửi; vẫn áp dụng hoa hồng giao dịch nếu đấu giá lại bán thành công. Không tự động lên lịch lại khi chưa có luồng xử lý. | **[CHỐT]** |
| **BR-CON-04** | Đơn Premium gửi kho tự động | Sau khi Seller chấp nhận và thanh toán phí Premium, hệ thống tạo đơn gửi kho có tracking chung cho Seller và Operations. Operations theo dõi đơn, xác nhận khi hàng thực sự đến để hệ thống ghi nhận kho vật lý; không có bước nhập vị trí kho thủ công. | **[CHỐT]** |
| **BR-APP-02** | Sai khác khi nhận hàng Premium | Nếu nhận hàng vật lý khác đáng kể so với hồ sơ đã duyệt hoặc đề xuất giá/phí, dừng lên lịch và chuyển AUCTION/Seller xác nhận cách xử lý; ngưỡng sai khác, sửa giá và xử lý phí phát sinh/hoàn phí chưa được xác định. | **[CẦN CHỐT]** |
| **BR-FEE-03** | Mức phí cụ thể các Tier | Mức tiền chi tiết từng Tier dịch vụ ký gửi Online/Premium và mức phí kiểm tra/hoàn phí nếu hủy Premium vẫn cần chốt; không nhầm với phí giao dịch bán trực tiếp hoặc hoa hồng đấu giá thành công. | **[CẦN CHỐT]** |
| **BR-FEE-04** | Hoa hồng đấu giá thành công | **[ĐỀ XUẤT]** Thu 6% giá bán chốt của giao dịch đấu giá hoàn tất thành công; ĐỘC LẬP với phí dịch vụ ký gửi Online/Premium đã thu trước. Không thu hoa hồng bán thành công đối với `UNSOLD` hoặc `TRANSACTION_NOT_COMPLETED`; cách tính khi refund/hủy cần chốt. | **[ĐỀ XUẤT]** |

---

### Nhóm 6: Đấu giá, Đặt giá, Cọc & Winner Default (AUC / BID / DEP / REP)

| Mã BR | Tên quy tắc | Nội dung chi tiết | Trạng thái |
| :--- | :--- | :--- | :---: |
| **BR-AUC-01** | Cấu hình phiên | MVP: 1 Event = 1 Lot. Chỉ hỗ trợ Manual Bid (loại bỏ Proxy/Auto Bid). Reserve Price là bắt buộc; Buy Now tùy chọn. | **[CHỐT]** |
| **BR-DEP-01** | Tiền cọc đấu giá | Tiền cọc tham gia = 10% Starting Price (chuyển sang trạng thái `LOCKED`). Phải khóa cọc mới được bid hoặc Buy Now. | **[CHỐT]** |
| **BR-BID-01** | Bước giá tối thiểu | Bước tăng tối thiểu = 5% Starting Price. Nếu 5% < 10.000đ: làm tròn 1.000đ; nếu $\ge$ 10.000đ: làm tròn 10.000đ. Min bid làm tròn lên. | **[CHỐT]** |
| **BR-BID-02** | Quy tắc Anti-Sniping | Đặt bid hợp lệ trong 10 phút cuối cùng sẽ tự động cộng thêm 3 phút vào thời điểm kết thúc phiên. | **[CHỐT]** |
| **BR-BID-03** | Xử lý Buy Now | Buyer bấm Buy Now hợp lệ sẽ lập tức đóng phiên ở mức giá Buy Now. Bid nhập $\ge$ Buy Now Price phải chuyển thành luồng xác nhận Buy Now. | **[CHỐT]** |
| **BR-AUC-02** | Phiên không đạt Reserve | Hết giờ mà giá cao nhất < Reserve Price: Chốt trạng thái `UNSOLD`, hoàn trả 100% cọc cho tất cả người tham gia. Seller có thể yêu cầu AUCTION lập phiên lại theo BR-CON-03 mà không trả thêm phí dịch vụ ký gửi. | **[CHỐT]** |
| **BR-AUC-03** | Hạn thanh toán của Winner | Người thắng có 24 giờ để thanh toán phần tiền còn lại (Winning Price - Cọc). | **[CHỐT]** |
| **BR-AUC-04** | Winner bùng thanh toán | Quá 24 giờ Winner không thanh toán: Mất 100% cọc (chia 70% bồi thường Seller / 30% sàn), phạt -20 Điểm uy tín, đóng giao dịch. TUYỆT ĐỐI KHÔNG mời Bidder thứ hai. | **[CHỐT]** |
| **BR-AUC-05** | Lỗi cổng thanh toán | Nếu Winner không thể thanh toán do lỗi hệ thống/gateway, không áp dụng chế tài tịch thu cọc hoặc trừ uy tín; chuyển Staff xác minh. | **[ĐỀ XUẤT]** |
| **BR-REP-01** | Điểm uy tín (Reputation) | Buyer và Seller có ví điểm riêng (khởi điểm 100). Giao dịch thành công +2; Hủy sai -10; Winner bùng cọc -20; Seller không giao hàng nghiêm trọng -20. | **[CHỐT]** |

---

### Nhóm 7: Giao hàng, Khiếu nại, Đổi trả & Giải ngân (SHIP / CAN / RET / FIN)

| Mã BR | Tên quy tắc | Nội dung chi tiết | Trạng thái |
| :--- | :--- | :--- | :---: |
| **BR-SHIP-01** | SLA Bàn giao GHN | Seller (Direct/Online) hoặc Akatsuki Kho (Premium) có 48 giờ thông thường, tối đa 72 giờ để GHN quét nhận thực tế. Chỉ tạo mã vận đơn chưa tính là bàn giao. | **[CHỐT]** |
| **BR-CAN-01** | Hủy đơn trước bàn giao | Buyer chỉ được gửi yêu cầu hủy khi GHN chưa xác nhận nhận hàng. Seller chấp thuận: hủy đơn, hoàn tiền prepaid 100%, không phạt uy tín 2 bên. | **[CHỐT]** |
| **BR-RET-01** | Cửa sổ 7 ngày đổi trả | Buyer có 7 ngày tính từ lúc GHN quét giao thành công (`DELIVERED`) để gửi khiếu nại trả hàng/hoàn tiền kèm bằng chứng. | **[CHỐT]** |
| **BR-RET-02** | Lý do đổi trả hợp lệ | Chỉ chấp nhận: hàng lỗi, sai mô tả nghiêm trọng, bể vỡ do vận chuyển, thiếu phụ kiện cam kết. Bác bỏ lý do: đổi ý, đặt nhầm, không thích. | **[CHỐT]** |
| **BR-FIN-01** | Giữ tiền 7 ngày (Payout Hold) | Toàn bộ khoản tiền thanh toán bị giữ 7 ngày. Bất kỳ yêu cầu Return nào mở đúng hạn đều KHÓA giải ngân (kể cả bước sang ngày thứ 8) cho đến khi vụ việc xử lý xong. | **[CHỐT]** |
| **BR-FIN-02** | Điều kiện giải ngân | Giải ngân Seller chỉ thực hiện khi: đủ 7 ngày sau giao hàng thành công, không có khiếu nại đang mở, và đã đối soát thu hộ hợp lệ (với đơn COD). | **[CHỐT]** |
| **BR-FIN-03** | Dual Approval phê duyệt kép | Đề xuất giải ngân Payout $\ge$ 50 triệu hoặc điều chỉnh tồn kho $\ge$ 20 triệu phải có 2 người phê duyệt. | **[CẦN CHỐT]** |