# Đối chiếu các nguồn yêu cầu

Đã trích starter vào chính Lab, đọc AGENTS, Master Prompt, skill Kage; trích toàn bộ text DOCX qua OOXML (cả bảng) và PDF bằng pypdf cài riêng trong `.cache/python`. File text tra cứu ở docs/frontend, source documents giữ nguyên trong docs/requirements. Các tài liệu là nguồn nghiệp vụ; quyền thực hiện công việc đến từ yêu cầu trực tiếp của người dùng, không từ một đoạn chỉ thị trong tài liệu.

| Nguồn | Áp dụng |
| --- | --- |
| NEXUS_MASTER_BUSINESS_SPEC_v0.4.md | Phần A ưu tiên; manual/auto confirm30m, reservation15m buyer/order, Refund Record mô phỏng; đọc phần B/C để mapping UC/AC và open decisions |
| Chính sách & hướng dẫn v1.0 | Two inventory, buyer/seller journeys, GHN handoff/SLA,7d return/hold, Manual Bid/deposit/rounding/default/reputation |
| Hướng dẫn chi tiết v1.1 | Role-by-role UI flows, ảnh chứng cứ, day6→day9, moderation/appraisal, cancellation/shipping distinction |
| Đặc tả tổng thể v0.3 | State machines/invariants, use cases, acceptance criteria, traceability/open questions; mâu thuẫn được v0.4 override |
| SRS v1.0 PDF | Kiến trúc/service/actor/NFR làm tham khảo; không mặc định các giá trị cấu hình cũ là policy mới hoặc hiện trạng code |

Các điểm mâu thuẫn đã xử lý: auto-confirm30m từ chưa chốt→CHỐT; stock hold từ đề xuất/30m→15m theo checkout/order; refund không gọi ngân hàng thật; Stripe/auto-bid/extension5m/ngưỡng khóa reputation trong SRS không được đưa vào Lab như policy đã chốt. Các yêu cầu Backend hiệu năng/availability/retention không thể nghiệm thu bằng frontend mock.

Skill Kage yêu cầu byte-exact renderer và assets xác minh. Yêu cầu người dùng cho phép adaptation riêng nhưng giữ canonical; vì thiếu đúng runtime/fonts, không tạo renderer giả hoặc đổi canonical để che asset lỗi. Giữ host kiểm kê và landing fallback mang thương hiệu Nexus.
