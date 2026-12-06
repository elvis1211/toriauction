import { ApiError } from "@/services/apiError";
import React, { useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useLab } from "@/lab/store";
import { loginDestination } from "../loginDestination";
import { WashiField } from "../../../shared/ui/WashiPrimitives";

export function SellerLogin() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isVerified = searchParams.get("verified") === "true";
  const { signIn } = useLab();
  const submitting = useRef(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current) return;
    setError(null);

    if (!email.trim() || !password) {
      setError("Vui lòng nhập đầy đủ email và mật khẩu.");
      return;
    }

    submitting.current = true;
    setLoading(true);
    try {
      await signIn({
        email: email.trim().toLowerCase(),
        password,
        portal: "SELLER",
      });
      const next = loginDestination(searchParams.get("next"));
      navigate(next ?? "/seller", { replace: Boolean(next) });
    } catch (err) {
      if ((err instanceof ApiError && err.code === "ACCESS_DENIED") || (err instanceof Error ? err.message : "")?.includes("Cổng")) {
        setError("Tài khoản của bạn không thuộc phân hệ Người bán (Seller). Vui lòng đăng nhập đúng Cổng Người mua hoặc Cổng nội bộ.");
      } else {
        setError((err instanceof Error ? err.message : "") || "Email hoặc mật khẩu không chính xác.");
      }
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  return (
    <main className="washi-auth-page">
      <div className="washi-auth-head">
        <span className="washi-micro-label">CỔNG NGƯỜI BÁN · SELLER</span>
        <h1>Cổng Đăng Nhập Người Bán</h1>
        <p>Dành cho đối tác bán hàng, chủ sở hữu sản phẩm và đối tác ký gửi đấu giá.</p>
      </div>

      <section className="washi-auth-card washi-auth-card-accent">
        <div className="washi-auth-notice washi-auth-notice-warm">
          <strong>Khu vực quản trị bán hàng:</strong> Chỉ tài khoản Người bán (Seller) mới có quyền truy cập. Tài khoản Người mua không thể đăng nhập tại cổng này.
        </div>

        {isVerified ? (
          <div className="washi-auth-notice washi-auth-notice-success" role="status">
            Tài khoản Người bán đã được xác minh OTP thành công. Vui lòng đăng nhập để tiếp tục hoàn tất hồ sơ KYC.
          </div>
        ) : null}

        {error ? (
          <div className="washi-auth-notice washi-auth-notice-danger" role="alert">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="washi-auth-form">
          <WashiField label="Địa chỉ Email Người bán" htmlFor="seller-login-email" required>
            <input
              id="seller-login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seller@example.com"
              className="washi-input"
            />
          </WashiField>

          <WashiField label="Mật khẩu" htmlFor="seller-login-password" required>
            <input
              id="seller-login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              className="washi-input"
            />
          </WashiField>

          <button
            type="submit"
            disabled={loading}
            className="washi-btn washi-btn-primary washi-btn-lg"
            style={{ width: "100%" }}
          >
            {loading ? "Đang xác thực…" : "Đăng Nhập Cổng Người Bán"}
          </button>
        </form>

        <div className="washi-auth-footer">
          <p style={{ margin: 0 }}>
            Chưa có tài khoản Người bán?{" "}
            <Link to="/register/seller">Đăng ký mở gian hàng</Link>
          </p>
          <p style={{ margin: 0 }}>
            Bạn là Người mua?{" "}
            <Link to="/login/buyer">Chuyển sang Cổng Người mua →</Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default SellerLogin;
