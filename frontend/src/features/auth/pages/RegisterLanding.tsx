import { Link } from "react-router-dom";
import { ShoppingBag, Store, ArrowRight } from "lucide-react";

export function RegisterLanding() {
  return (
    <main className="washi-auth-page-wide">
      <div className="washi-auth-head">
        <span className="washi-micro-label">ĐĂNG KÝ TÀI KHOẢN TORII</span>
        <h1>Tạo tài khoản Torii</h1>
        <p>
          Theo quy tắc tách biệt vai trò thương mại, vui lòng dùng email riêng cho
          mỗi tài khoản nếu bạn vừa mua vừa bán.
        </p>
      </div>

      <div className="washi-portal-grid">
        <section className="washi-portal-card">
          <div className="washi-portal-icon washi-portal-icon-buyer" aria-hidden="true">
            <ShoppingBag size={22} />
          </div>
          <h2>Người mua</h2>
          <p>
            Mua sản phẩm cố định, tham gia phiên đấu giá minh bạch, quản lý địa
            chỉ giao nhận và theo dõi đơn hàng.
          </p>
          <Link className="washi-btn washi-btn-primary washi-btn-md" to="/register/buyer" style={{ marginTop: "auto", width: "fit-content" }}>
            <span>Đăng ký Người mua</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </section>

        <section className="washi-portal-card">
          <div className="washi-portal-icon washi-portal-icon-seller" aria-hidden="true">
            <Store size={22} />
          </div>
          <h2>Người bán</h2>
          <p>
            Đăng bán trực tiếp hoặc gửi yêu cầu ký gửi đấu giá sau khi hoàn tất
            xác minh email và định danh KYC.
          </p>
          <Link className="washi-btn washi-btn-primary washi-btn-md" to="/register/seller" style={{ marginTop: "auto", width: "fit-content" }}>
            <span>Đăng ký Người bán</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </section>
      </div>

      <div className="washi-auth-footer">
        <p style={{ margin: 0 }}>
          Đã có tài khoản? <Link to="/login">Chọn cổng đăng nhập</Link>
        </p>
      </div>
    </main>
  );
}
