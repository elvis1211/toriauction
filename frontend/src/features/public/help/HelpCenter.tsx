import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShoppingBag, Store, Shield, HelpCircle, BookOpen, ArrowRight } from "lucide-react";

export function HelpCenter() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<"buyer" | "seller" | "staff" | "faq">(() =>
    location.pathname === "/faq" ? "faq" : "buyer",
  );

  useEffect(() => {
    if (location.pathname === "/faq") {
      setActiveTab("faq");
    }
  }, [location.pathname]);

  const buyerSteps = [
    { step: 1, title: "Đăng ký tài khoản Người mua", desc: "Truy cập Cổng Đăng ký Người mua, nhập họ tên, email và mật khẩu, đồng thời xác nhận các văn bản chính sách hiện hành." },
    { step: 2, title: "Xác minh OTP qua Email", desc: "Nhập mã OTP 6 số gửi về email đăng ký trong thời hạn hiệu lực để kích hoạt tài khoản." },
    { step: 3, title: "Duyệt danh mục sản phẩm đa dạng", desc: "Tìm kiếm và lọc sản phẩm theo danh mục, tình trạng và khoảng giá trên Marketplace hoặc theo dõi các phiên tại Sàn Đấu giá." },
    { step: 4, title: "Quản lý địa chỉ giao nhận chuẩn GHN", desc: "Cập nhật địa chỉ nhận hàng gồm Tỉnh/Thành, Quận/Huyện và Phường/Xã trong Hồ sơ để hệ thống tính phí vận chuyển chính xác khi thanh toán." },
    { step: 5, title: "Mua trực tiếp qua Giỏ hàng hoặc Mua ngay", desc: "Thêm sản phẩm vào giỏ hàng hoặc dùng nút Mua ngay để chuyển thẳng tới bước thanh toán (hỗ trợ COD hoặc VNPay khi cổng thanh toán đang hoạt động)." },
    { step: 6, title: "Chấp thuận Quy chế Đấu giá trước khi đặt cọc", desc: "Đọc và lưu chấp thuận bản Quy chế Đấu giá có hiệu lực tại trang Quy chế Đấu giá hoặc ngay trong trang chi tiết phiên." },
    { step: 7, title: "Khóa tiền cọc tham gia (10% giá khởi điểm)", desc: "Khi phiên ở trạng thái Đang diễn ra (LIVE) và ví có đủ số dư khả dụng, thực hiện khóa cọc để mở quyền trả giá." },
    { step: 8, title: "Đặt giá hợp lệ & chống giật giá (Anti-sniping)", desc: "Mức giá đặt phải đạt tối thiểu mức giá hợp lệ tiếp theo do hệ thống tính từ dữ liệu phiên. Lượt trả giá trong 10 phút cuối tự động gia hạn thêm 3 phút." },
    { step: 9, title: "Mua Ngay trong phiên (nếu được cấu hình)", desc: "Khi phiên có thiết lập giá Mua Ngay và bạn đã đặt cọc hợp lệ, bạn có thể chốt phiên ngay theo mức giá hiển thị." },
    { step: 10, title: "Thanh toán nghĩa vụ trúng đấu giá trong 24 giờ", desc: "Khi phiên kết thúc thành công (SOLD), người thắng thực hiện xác nhận địa chỉ và thanh toán phần còn lại (Giá trúng trừ tiền cọc đã khóa) qua VNPay trong hạn 24 giờ." },
    { step: 11, title: "Theo dõi đơn hàng & vận đơn", desc: "Kiểm tra tiến độ xác nhận, vận đơn giao hàng và trạng thái thanh toán tại mục Đơn hàng của tôi." },
    { step: 12, title: "Hậu mãi đổi trả / hoàn tiền trong 7 ngày", desc: "Trong vòng 7 ngày kể từ khi đơn giao thành công, nếu sản phẩm lỗi hoặc sai mô tả, bạn có thể gửi yêu cầu trả hàng/hoàn tiền kèm lý do rõ ràng tại trang Chi tiết đơn hàng." },
  ];

  const sellerSteps = [
    { step: 1, title: "Đăng ký tài khoản Người bán độc lập", desc: "Dùng email riêng để đăng ký tài khoản Người bán và xác minh OTP qua email." },
    { step: 2, title: "Hoàn tất hồ sơ định danh KYC", desc: "Nộp thông tin và ảnh giấy tờ xác thực tại trang Xác minh Người bán để nhóm Kiểm duyệt (REVIEW) xem xét." },
    { step: 3, title: "Đăng sản phẩm Bán cố định (FIXED)", desc: "Tạo sản phẩm từ tab Kho hàng trong Kênh Người Bán với danh mục thực tế, mô tả 25–250 ký tự và từ 3 đến 10 hình ảnh." },
    { step: 4, title: "Cập nhật hoặc gửi phiên bản chỉnh sửa", desc: "Sản phẩm bị từ chối có thể chỉnh sửa và gửi duyệt lại; sản phẩm đã duyệt gửi chỉnh sửa qua luồng Revision mà không làm gián đoạn tin đang hiển thị." },
    { step: 5, title: "Gửi yêu cầu Ký gửi Đấu giá (Online hoặc Premium)", desc: "Tạo sản phẩm loại Ký gửi rồi mở biểu mẫu Ký gửi, cung cấp giá kỳ vọng tham khảo và ghi chú cho Chuyên viên Đấu giá." },
    { step: 6, title: "Thương lượng đề xuất thẩm định (Proposal)", desc: "Xem đề xuất giá khởi điểm, giá sàn ẩn, giá Mua Ngay (nếu có) và biểu phí áp dụng; chấp nhận hoặc yêu cầu thẩm định lại có lý do cụ thể." },
    { step: 7, title: "Khai báo vận chuyển nhập kho (đối với Premium)", desc: "Với ký gửi Premium, khai báo mã vận đơn gửi về kho để nhóm Kho vận (OPERATIONS) xác nhận tiếp nhận vật lý." },
    { step: 8, title: "Xác nhận đơn bán & bàn giao vận chuyển", desc: "Theo dõi và xác nhận đơn mới, xử lý yêu cầu hủy/trả hàng hợp lệ và đồng bộ trạng thái vận đơn tại tab Đơn bán." },
    { step: 9, title: "Theo dõi doanh thu & giải ngân", desc: "Kiểm tra các khoản đã giải ngân và đang chờ đối soát tại tab Tài chính trong Kênh Người Bán." },
  ];

  const staffGroups = [
    { code: "REVIEW", name: "Kiểm duyệt & KYC", desc: "Nhận việc và xét duyệt hồ sơ KYC Người bán, kiểm duyệt sản phẩm mới và bản chỉnh sửa sản phẩm." },
    { code: "AUCTION", name: "Ký gửi & Đấu giá", desc: "Thẩm định hồ sơ ký gửi, lập đề xuất giá (Proposal), lên lịch và điều hành các phiên đấu giá." },
    { code: "OPERATIONS", name: "Kho vận & Lưu ký", desc: "Xác nhận tiếp nhận hàng ký gửi Premium tại kho và phối hợp xử lý tác vụ vận hành giao nhận." },
    { code: "SUPPORT", name: "CSKH & Khiếu nại", desc: "Xử lý yêu cầu hủy đơn, khiếu nại trả hàng/hoàn tiền và tranh chấp giữa Người mua và Người bán." },
    { code: "FINANCE", name: "Tài chính & Đối soát", desc: "Đối soát giao dịch VNPay/COD, xử lý hoàn tiền và quản lý giải ngân cho Người bán theo chính sách." },
    { code: "ADMIN", name: "Quản trị hệ thống", desc: "Quản lý tài khoản, phân nhóm quyền Staff, danh mục sản phẩm, nhật ký kiểm toán và ban hành văn bản chính sách." },
  ];

  const faqs = [
    {
      q: "Tôi có thể vừa mua hàng vừa bán hàng trên cùng một tài khoản không?",
      a: "Không. Tài khoản Người mua (Buyer) và Người bán (Seller) tách biệt hoàn toàn để ngăn ngừa tự mua và đảm bảo tính minh bạch. Nếu cần dùng cả hai vai trò, vui lòng đăng ký bằng hai địa chỉ email khác nhau.",
    },
    {
      q: "Tiền cọc tham gia đấu giá hoạt động như thế nào?",
      a: "Mức cọc bằng 10% giá khởi điểm của phiên và được tạm khóa trong ví khi bạn xác nhận tham gia. Nếu không thắng hoặc phiên kết thúc không bán được (UNSOLD), tiền cọc được hoàn lại về số dư khả dụng.",
    },
    {
      q: "Thời hạn thanh toán sau khi trúng đấu giá là bao lâu?",
      a: "Người thắng cuộc có 24 giờ kể từ khi phiên chốt thành công để hoàn tất thanh toán phần còn lại theo Quy chế Đấu giá hiện hành.",
    },
    {
      q: "Cơ chế chống giật giá (Anti-sniping) hoạt động ra sao?",
      a: "Nếu có lượt trả giá hợp lệ trong 10 phút cuối trước thời điểm đóng phiên, hệ thống tự động cộng thêm 3 phút để các người tham gia khác có thời gian phản hồi công bằng.",
    },
    {
      q: "Thời hạn gửi yêu cầu đổi trả / hoàn tiền là bao lâu?",
      a: "Người mua có thể gửi yêu cầu trả hàng / hoàn tiền trong vòng 7 ngày kể từ khi đơn hàng được giao thành công, trực tiếp tại trang Chi tiết đơn hàng.",
    },
  ];

  return (
    <main className="washi-editorial-page">
      <div className="washi-ops-banner" style={{ marginBottom: 0 }}>
        <div>
          <span className="washi-micro-label">TRỢ GIÚP &amp; HƯỚNG DẪN SỬ DỤNG</span>
          <h1>Trung Tâm Trợ Giúp Torii</h1>
          <p>
            Hướng dẫn thao tác theo từng vai trò và câu hỏi thường gặp. Nội dung
            quy định pháp lý chính thức luôn được công bố tập trung tại trang
            Chính sách và Quy chế Đấu giá.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link to="/auction-rules" className="washi-btn washi-btn-outline washi-btn-sm">
            <BookOpen size={14} aria-hidden="true" />
            <span>Quy chế Đấu giá</span>
          </Link>
          <Link to="/policies" className="washi-btn washi-btn-outline washi-btn-sm">
            <span>Chính sách nền tảng</span>
          </Link>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="washi-tabs" role="tablist" aria-label="Nhóm hướng dẫn" style={{ marginBottom: 0 }}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "buyer"}
          onClick={() => setActiveTab("buyer")}
          className={activeTab === "buyer" ? "washi-tab active" : "washi-tab"}
        >
          <ShoppingBag size={15} aria-hidden="true" />
          <span>Người Mua ({buyerSteps.length} bước)</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "seller"}
          onClick={() => setActiveTab("seller")}
          className={activeTab === "seller" ? "washi-tab active" : "washi-tab"}
        >
          <Store size={15} aria-hidden="true" />
          <span>Người Bán ({sellerSteps.length} bước)</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "staff"}
          onClick={() => setActiveTab("staff")}
          className={activeTab === "staff" ? "washi-tab active" : "washi-tab"}
        >
          <Shield size={15} aria-hidden="true" />
          <span>Vận hành Nội bộ (5 Nhóm Staff)</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "faq"}
          onClick={() => setActiveTab("faq")}
          className={activeTab === "faq" ? "washi-tab active" : "washi-tab"}
        >
          <HelpCircle size={15} aria-hidden="true" />
          <span>Câu Hỏi Thường Gặp (FAQ)</span>
        </button>
      </div>

      {/* Tab Content: Buyer */}
      {activeTab === "buyer" && (
        <section style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="washi-ops-toolbar">
            <span style={{ fontSize: 13.5, fontWeight: 500, color: "var(--washi-ink)" }}>
              Sẵn sàng mua sắm hoặc tham gia đấu giá trên Torii?
            </span>
            <Link to="/register/buyer" className="washi-btn washi-btn-primary washi-btn-sm">
              <span>Đăng ký Người mua</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="washi-pillar-grid">
            {buyerSteps.map((s) => (
              <article key={s.step} className="washi-pillar-card">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="washi-badge washi-badge-vermilion" style={{ fontFamily: "var(--font-washi-mono)" }}>
                    {String(s.step).padStart(2, "0")}
                  </span>
                  <h4>{s.title}</h4>
                </div>
                <p>{s.desc}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Tab Content: Seller */}
      {activeTab === "seller" && (
        <section style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="washi-ops-toolbar">
            <span style={{ fontSize: 13.5, fontWeight: 500, color: "var(--washi-ink)" }}>
              Bạn muốn đăng bán trực tiếp hoặc gửi ký gửi đấu giá?
            </span>
            <Link to="/register/seller" className="washi-btn washi-btn-primary washi-btn-sm">
              <span>Đăng ký Người bán</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="washi-pillar-grid">
            {sellerSteps.map((s) => (
              <article key={s.step} className="washi-pillar-card">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="washi-badge washi-badge-gold" style={{ fontFamily: "var(--font-washi-mono)" }}>
                    {String(s.step).padStart(2, "0")}
                  </span>
                  <h4>{s.title}</h4>
                </div>
                <p>{s.desc}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Tab Content: Staff */}
      {activeTab === "staff" && (
        <section style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="washi-ops-toolbar">
            <span style={{ fontSize: 13.5, fontWeight: 500, color: "var(--washi-ink)" }}>
              Phân quyền nội bộ tách bạch theo 5 nhóm chuyên môn và Quản trị viên.
            </span>
            <Link to="/internal/login" className="washi-btn washi-btn-outline washi-btn-sm">
              <span>Mở Cổng Nội bộ</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="washi-pillar-grid">
            {staffGroups.map((g) => (
              <article key={g.code} className="washi-pillar-card">
                <span className="washi-badge washi-badge-neutral" style={{ width: "fit-content", fontFamily: "var(--font-washi-mono)" }}>
                  {g.code}
                </span>
                <h4>{g.name}</h4>
                <p>{g.desc}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Tab Content: FAQ */}
      {activeTab === "faq" && (
        <section className="washi-ledger-list">
          {faqs.map((item, idx) => (
            <article key={idx} className="washi-ops-card">
              <h3 style={{ margin: "0 0 8px", fontSize: 15.5, fontWeight: 700 }}>{item.q}</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65 }}>{item.a}</p>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default HelpCenter;
