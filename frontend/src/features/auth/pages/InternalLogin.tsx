import { ApiError } from "@/services/apiError";
import React, { useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Shield } from "lucide-react";
import { useLab } from "@/lab/store";
import { loginDestination } from "../loginDestination";
import { WashiField } from "../../../shared/ui/WashiPrimitives";

export function InternalLogin() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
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
      setError("Vui lòng nhập đầy đủ thông tin định danh nội bộ.");
      return;
    }

    submitting.current = true;
    setLoading(true);
    try {
      const user = await signIn({
        email: email.trim().toLowerCase(),
        password,
        portal: "INTERNAL",
      });
      const roles = user.roles?.length ? user.roles : [user.role];
      const next = loginDestination(searchParams.get("next"));
      navigate(next ?? (roles.includes("ADMIN") ? "/admin" : "/staff"), { replace: Boolean(next) });
    } catch (err) {
      if ((err instanceof ApiError && err.code === "ACCESS_DENIED") || (err instanceof Error ? err.message : "")?.includes("Cổng")) {
        setError("Truy cập bị từ chối: Tài khoản thương mại (Buyer / Seller) không có thẩm quyền truy cập cổng điều hành nội bộ.");
      } else {
        setError((err instanceof Error ? err.message : "") || "Email nội bộ hoặc mật khẩu không chính xác.");
      }
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  return (
    <main className="washi-auth-page">
      <div className="washi-auth-head">
        <span className="washi-micro-label">CỔNG NỘI BỘ · STAFF &amp; ADMIN</span>
        <h1>Cổng Kiểm Soát Nội Bộ (Staff &amp; Admin)</h1>
        <p>Hệ thống điều hành tác vụ kiểm định, đấu giá, kho vận, hỗ trợ và tài chính sàn Torii.</p>
      </div>

      <section className="washi-auth-card washi-auth-card-accent">
        <div className="washi-auth-notice washi-auth-notice-warm">
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, marginBottom: 4 }}>
            <Shield size={16} aria-hidden="true" />
            <span>CẢNH BÁO AN NINH &amp; GIÁM SÁT TRUY CẬP</span>
          </div>
          <p style={{ margin: 0 }}>
            Chỉ dành cho Cán bộ nhân viên các bộ phận Kiểm duyệt, Đấu giá, Kho vận, CSKH, Tài chính và Quản trị viên hệ thống. Mọi phiên truy cập đều được ghi nhật ký kiểm toán.
          </p>
        </div>

        {error ? (
          <div className="washi-auth-notice washi-auth-notice-danger" role="alert">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="washi-auth-form">
          <WashiField label="Email công vụ nội bộ" htmlFor="internal-login-email" required>
            <input
              id="internal-login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nhansu@torii.vn"
              className="washi-input"
              style={{ fontFamily: "var(--font-washi-mono)" }}
            />
          </WashiField>

          <WashiField label="Mật khẩu bảo mật" htmlFor="internal-login-password" required>
            <input
              id="internal-login-password"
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
            {loading ? "Đang thẩm tra phiên…" : "Xác Thực Quyền Truy Cập Nội Bộ"}
          </button>
        </form>

        <div className="washi-auth-footer">
          <p style={{ margin: 0 }}>
            Khách hàng hoặc Đối tác thương mại?{" "}
            <Link to="/login/buyer">Cổng Người mua</Link> ·{" "}
            <Link to="/login/seller">Cổng Người bán</Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default InternalLogin;
