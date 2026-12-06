import { ApiError } from "@/services/apiError";
import React, { useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useLab } from "@/lab/store";
import { loginDestination } from "../loginDestination";
import { WashiField } from "../../../shared/ui/WashiPrimitives";

export function BuyerLogin() {
  const navigate = useNavigate();
  const returnSearch: unknown = useLocation().state?.vnpayReturnSearch;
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
        portal: "BUYER",
      });
      if (typeof returnSearch === "string" && (returnSearch === "" || returnSearch.startsWith("?"))) {
        navigate({ pathname: "/checkout/vnpay-return", search: returnSearch }, { replace: true });
      } else {
        const next = loginDestination(searchParams.get("next"));
        navigate(next ?? "/auctions", { replace: Boolean(next) });
      }
    } catch (err) {
      if ((err instanceof ApiError && err.code === "ACCESS_DENIED") || (err instanceof Error ? err.message : "")?.includes("Cổng")) {
        setError("Tài khoản của bạn không thuộc phân hệ Người mua (Buyer). Vui lòng đăng nhập đúng cổng Người bán hoặc Cổng nội bộ.");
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
        <span className="washi-micro-label">CỔNG NGƯỜI MUA · BUYER</span>
        <h1>Đăng Nhập Người Mua</h1>
        <p>Cổng đăng nhập dành riêng cho khách hàng cá nhân mua sắm và đấu giá.</p>
      </div>

      <section className="washi-auth-card washi-auth-card-accent">
        <div className="washi-auth-notice washi-auth-notice-info">
          <strong>Lưu ý cổng truy cập:</strong> Chỉ tài khoản Người mua (Buyer) mới có thể đăng nhập tại đây. Tài khoản Người bán vui lòng sử dụng Cổng Người bán.
        </div>

        {isVerified ? (
          <div className="washi-auth-notice washi-auth-notice-success" role="status">
            Tài khoản của bạn đã được xác minh OTP thành công. Vui lòng đăng nhập để tiếp tục.
          </div>
        ) : null}

        {error ? (
          <div className="washi-auth-notice washi-auth-notice-danger" role="alert">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="washi-auth-form">
          <WashiField label="Địa chỉ Email" htmlFor="buyer-login-email" required>
            <input
              id="buyer-login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="buyer@example.com"
              className="washi-input"
            />
          </WashiField>

          <WashiField label="Mật khẩu" htmlFor="buyer-login-password" required>
            <input
              id="buyer-login-password"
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
            {loading ? "Đang xác thực…" : "Đăng Nhập Người Mua"}
          </button>
        </form>

        <div className="washi-auth-footer">
          <p style={{ margin: 0 }}>
            Chưa có tài khoản Người mua?{" "}
            <Link to="/register/buyer">Đăng ký ngay</Link>
          </p>
          <p style={{ margin: 0 }}>
            Bạn là Người bán?{" "}
            <Link to="/login/seller">Chuyển sang Cổng Người bán →</Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default BuyerLogin;
