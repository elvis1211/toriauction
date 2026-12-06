import { Link, useSearchParams } from "react-router-dom";
import { ShoppingBag, Store, Shield, ArrowRight } from "lucide-react";
import { loginDestination } from "../loginDestination";
import { SessionExpiredNotice } from "../../../shared/ui/WashiStateViews";

export function LoginLanding() {
  const [searchParams] = useSearchParams();
  const next = loginDestination(searchParams.get("next"));
  const expired = searchParams.get("expired") === "1";
  const search = next ? new URLSearchParams({ next }).toString() : undefined;

  return (
    <main className="washi-auth-page-wide">
      <div className="washi-auth-head">
        <span className="washi-micro-label">CỔNG ĐĂNG NHẬP TORII</span>
        <h1>Chào mừng trở lại với Torii</h1>
        <p>
          Lựa chọn đúng cổng đăng nhập theo vai trò tài khoản để bảo đảm phân
          tách thương mại và quyền hạn phù hợp.
        </p>
      </div>

      {expired ? <SessionExpiredNotice inline loginTo="/login/buyer" /> : null}

      <div className="washi-portal-grid">
        <Link to={{ pathname: "/login/buyer", search }} className="washi-portal-card">
          <div className="washi-portal-icon washi-portal-icon-buyer" aria-hidden="true">
            <ShoppingBag size={22} />
          </div>
          <div>
            <h2>Cổng Người mua (Buyer)</h2>
            <p>
              Dành cho khách hàng mua sắm trực tiếp trên nhiều danh mục, quản lý
              đơn hàng, ví và tham gia đấu giá minh bạch.
            </p>
          </div>
          <span className="washi-portal-cta">
            <span>Đăng nhập Người mua</span>
            <ArrowRight size={14} aria-hidden="true" />
          </span>
        </Link>

        <Link to={{ pathname: "/login/seller", search }} className="washi-portal-card">
          <div className="washi-portal-icon washi-portal-icon-seller" aria-hidden="true">
            <Store size={22} />
          </div>
          <div>
            <h2>Cổng Người bán (Seller)</h2>
            <p>
              Dành cho nhà bán hàng quản lý kho sản phẩm, gửi yêu cầu ký gửi đấu
              giá, xử lý đơn bán và theo dõi giải ngân.
            </p>
          </div>
          <span className="washi-portal-cta">
            <span>Đăng nhập Người bán</span>
            <ArrowRight size={14} aria-hidden="true" />
          </span>
        </Link>

        <Link to={{ pathname: "/internal/login", search }} className="washi-portal-card">
          <div className="washi-portal-icon washi-portal-icon-internal" aria-hidden="true">
            <Shield size={22} />
          </div>
          <div>
            <h2>Cổng Nội bộ (Staff / Admin)</h2>
            <p>
              Dành cho 5 nhóm chuyên môn (Kiểm duyệt, Đấu giá, Kho vận, Hỗ trợ,
              Tài chính) và Quản trị viên hệ thống.
            </p>
          </div>
          <span className="washi-portal-cta">
            <span>Đăng nhập Nội bộ</span>
            <ArrowRight size={14} aria-hidden="true" />
          </span>
        </Link>
      </div>

      <div className="washi-auth-footer">
        <p style={{ margin: 0 }}>
          Chưa có tài khoản?{" "}
          <Link to="/register">Đăng ký tài khoản mới tại đây</Link>
        </p>
      </div>
    </main>
  );
}

export default LoginLanding;
