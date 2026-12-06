import { Link } from "react-router-dom";
import { ShieldCheck, Scale, BookOpenCheck, Warehouse, ArrowRight } from "lucide-react";

export function AboutTorii() {
  return (
    <main className="washi-editorial-page">
      <div className="washi-auth-head" style={{ marginBottom: 0 }}>
        <span className="washi-micro-label">VỀ NỀN TẢNG · TORII | 鳥居</span>
        <h1>Về Sàn Giao Dịch Torii</h1>
        <p>
          Sàn giao dịch thương mại điện tử đa danh mục kết hợp đấu giá ký gửi
          minh bạch, kiểm duyệt hồ sơ rõ ràng và đối soát thanh toán tách bạch.
        </p>
      </div>

      <section className="washi-editorial-hero">
        <span className="washi-badge washi-badge-vermilion">TORII | 鳥居</span>
        <h2>Không gian giao dịch đa danh mục minh bạch</h2>
        <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.7, maxWidth: "68ch" }}>
          <strong>Torii (鳥居)</strong> là nền tảng kết nối người mua và người bán
          trên nhiều nhóm sản phẩm được kiểm duyệt — từ đồ gia dụng, thiết bị điện
          tử, đồng hồ, thời trang đến vật phẩm sưu tầm và sản phẩm ký gửi đấu giá.
          Mọi quy trình từ duyệt sản phẩm, định danh người bán (KYC), khóa cọc
          đấu giá đến xử lý đơn hàng đều tuân thủ quy chế công khai và ghi nhận
          lịch sử tác nghiệp rõ ràng.
        </p>
      </section>

      <section>
        <h2 style={{ margin: "0 0 14px", fontSize: "1.2rem", fontWeight: 700 }}>
          Bốn trụ cột vận hành cốt lõi
        </h2>
        <div className="washi-pillar-grid-2x2">
          <article className="washi-pillar-card">
            <div className="washi-portal-icon washi-portal-icon-seller" aria-hidden="true">
              <ShieldCheck size={20} />
            </div>
            <h3>1. Kiểm duyệt trước khi niêm yết</h3>
            <p>
              Hồ sơ sản phẩm bán cố định và hồ sơ định danh KYC của người bán được
              nhóm Kiểm duyệt rà soát trước khi công khai trên sàn. Các
              chỉnh sửa sản phẩm đã duyệt đi qua luồng xét duyệt phiên bản để giữ
              tính nhất quán.
            </p>
          </article>

          <article className="washi-pillar-card">
            <div className="washi-portal-icon washi-portal-icon-internal" aria-hidden="true">
              <Scale size={20} />
            </div>
            <h3>2. Tách biệt vai trò thương mại</h3>
            <p>
              Tài khoản Người mua và Người bán vận hành độc lập.
              Người bán không thể tự mua hoặc tự đặt giá cho sản phẩm của chính
              mình, bảo vệ tính công bằng cho cả phiên bán cố định và đấu giá.
            </p>
          </article>

          <article className="washi-pillar-card">
            <div className="washi-portal-icon washi-portal-icon-internal" aria-hidden="true">
              <BookOpenCheck size={20} />
            </div>
            <h3>3. Đấu giá và sổ cái minh bạch</h3>
            <p>
              Tiền cọc đấu giá, biến động ví, thanh toán trực tuyến qua cổng VNPay
              (khi được cấu hình) hoặc thanh toán khi nhận hàng (COD) và hoàn tiền
              đều ghi nhận trạng thái rõ ràng, có đối soát bởi nhóm Tài chính.
            </p>
          </article>

          <article className="washi-pillar-card">
            <div className="washi-portal-icon washi-portal-icon-seller" aria-hidden="true">
              <Warehouse size={20} />
            </div>
            <h3>4. Ký gửi Online &amp; Premium theo quy trình</h3>
            <p>
              Người bán có thể chọn ký gửi Online hoặc ký gửi lưu kho Premium. Hàng
              Premium được nhóm Kho vận xác nhận nhập kho vật lý trước
              khi mở phiên, cùng cơ chế hỗ trợ đổi trả trong 7 ngày theo chính sách.
            </p>
          </article>
        </div>
      </section>

      <section className="washi-ops-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h3 style={{ margin: 0, fontSize: 16 }}>Biểu tượng Cổng Torii &amp; Trải nghiệm Trang chủ</h3>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65 }}>
          Cổng Torii (鳥居) trên trang chủ dẫn người dùng bước vào không gian giao
          dịch đa danh mục của sàn. Bạn có thể mở trang chủ hoặc đi thẳng tới
          Marketplace và các phiên đấu giá đang diễn ra bất cứ lúc nào.
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/" className="washi-btn washi-btn-outline washi-btn-sm">
            <span>Mở Trang chủ Cổng Torii</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link to="/products" className="washi-btn washi-btn-primary washi-btn-sm">
            <span>Khám phá Marketplace</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="washi-card-warm" style={{ padding: 20 }}>
        <p style={{ margin: "0 0 8px", fontWeight: 700, fontSize: 13.5, color: "var(--washi-ink)" }}>
          Tài liệu chính thức &amp; Minh bạch dịch vụ
        </p>
        <p style={{ margin: "0 0 12px", fontSize: 13.5, lineHeight: 1.6 }}>
          Phí vận chuyển, cổng thanh toán trực tuyến và biểu phí dịch vụ phụ thuộc
          vào cấu hình thực tế của nhà cung cấp và văn bản chính sách đang có hiệu
          lực trên hệ thống.
        </p>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13.5, fontWeight: 600 }}>
          <Link to="/policies" style={{ color: "var(--washi-vermilion)" }}>
            Chính sách &amp; Điều khoản →
          </Link>
          <Link to="/auction-rules" style={{ color: "var(--washi-vermilion)" }}>
            Quy chế Đấu giá →
          </Link>
          <Link to="/help" style={{ color: "var(--washi-vermilion)" }}>
            Trung tâm Trợ giúp →
          </Link>
        </div>
      </section>
    </main>
  );
}

export default AboutTorii;
