import React, { useState, useEffect, useRef } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { authApi } from "@/services/api/authApi";
import { CheckCircle2, AlertTriangle, ArrowLeft, RefreshCw, Mail, ShieldCheck } from "lucide-react";
import { WashiField } from "../../../shared/ui/WashiPrimitives";

export function OtpVerification() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const emailParam = searchParams.get("email") || "";
  const roleParam = searchParams.get("role") || "BUYER";

  const [email, setEmail] = useState(emailParam);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(60);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const maskEmail = (str: string) => {
    if (!str || !str.includes("@")) return str;
    const [user, domain] = str.split("@");
    if (user.length <= 2) return `${user[0]}***@${domain}`;
    return `${user[0]}***${user[user.length - 1]}@${domain}`;
  };

  const handleChange = (index: number, val: string) => {
    const clean = val.replace(/\D/g, "");
    if (!clean) {
      const next = [...otp];
      next[index] = "";
      setOtp(next);
      return;
    }

    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split("");
      const next = [...otp];
      chars.forEach((c, i) => {
        if (i < 6) next[i] = c;
      });
      setOtp(next);
      inputRefs.current[Math.min(chars.length, 5)]?.focus();
      return;
    }

    const next = [...otp];
    next[index] = clean;
    setOtp(next);

    if (index < 5 && clean) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted) {
      const next = [...otp];
      pasted.split("").forEach((c, i) => {
        if (i < 6) next[i] = c;
      });
      setOtp(next);
      inputRefs.current[Math.min(pasted.length, 5)]?.focus();
    }
  };

  const fullOtp = otp.join("");

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim()) {
      setError("Vui lòng cung cấp địa chỉ email đã đăng ký.");
      return;
    }
    if (fullOtp.length !== 6) {
      setError("Vui lòng nhập đầy đủ 6 chữ số mã xác thực OTP.");
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.verifyOtp({
        email: email.trim().toLowerCase(),
        otp: fullOtp,
      });

      if (res && res.success) {
        setSuccess("Xác thực tài khoản thành công! Đang chuyển hướng đến trang đăng nhập…");
        setTimeout(() => {
          if (roleParam.toUpperCase() === "SELLER") {
            navigate("/login/seller?verified=true");
          } else {
            navigate("/login/buyer?verified=true");
          }
        }, 1500);
      } else {
        setError(res?.message || "Mã xác thực không đúng hoặc đã hết hạn.");
      }
    } catch (err) {
      setError((err instanceof Error ? err.message : "") || "Mã xác thực OTP không đúng hoặc đã hết hạn.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setError(null);
    setSuccess(null);

    if (!email.trim()) {
      setError("Vui lòng nhập email để gửi lại mã OTP.");
      return;
    }

    setResending(true);
    try {
      const res = await authApi.resendOtp({ email: email.trim().toLowerCase() });
      if (res && res.success) {
        setSuccess("Mã OTP mới đã được gửi vào hộp thư của bạn.");
        setCooldown(60);
        setOtp(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
      } else {
        setError(res?.message || "Không thể gửi lại mã OTP. Vui lòng thử lại sau.");
      }
    } catch (err) {
      setError((err instanceof Error ? err.message : "") || "Lỗi khi yêu cầu gửi lại mã OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <main className="washi-auth-page">
      <section className="washi-auth-card washi-auth-card-accent">
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div
            className="washi-portal-icon washi-portal-icon-seller"
            style={{ margin: "0 auto 14px" }}
            aria-hidden="true"
          >
            <Mail size={22} />
          </div>
          <h1 style={{ margin: "0 0 8px", fontSize: "1.5rem", fontWeight: 700 }}>
            Xác thực mã OTP Email
          </h1>
          <p style={{ margin: "0 0 10px", fontSize: 13.5 }}>
            Hệ thống đã gửi mã xác thực gồm 6 chữ số đến hộp thư:
          </p>
          <div
            style={{
              display: "inline-block",
              padding: "4px 12px",
              borderRadius: "var(--washi-radius-sm)",
              background: "var(--washi-vermilion-soft)",
              border: "1px solid var(--washi-vermilion-border)",
              color: "var(--washi-vermilion)",
              fontFamily: "var(--font-washi-mono)",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {maskEmail(email) || "Chưa nhập địa chỉ email"}
          </div>
        </div>

        {error ? (
          <div className="washi-auth-notice washi-auth-notice-danger" role="alert" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        {success ? (
          <div className="washi-auth-notice washi-auth-notice-success" role="status" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <span>{success}</span>
          </div>
        ) : null}

        <form onSubmit={handleVerify} className="washi-auth-form">
          {!emailParam ? (
            <WashiField label="Địa chỉ Email" htmlFor="otp-email" required>
              <input
                id="otp-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nhap.email@domain.com"
                className="washi-input"
              />
            </WashiField>
          ) : null}

          <div>
            <p
              className="washi-micro-label"
              style={{ display: "block", textAlign: "center", marginBottom: 10 }}
            >
              Nhập mã xác thực 6 số
            </p>
            <div className="washi-otp-grid" onPaste={handlePaste}>
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  aria-label={`Chữ số OTP thứ ${idx + 1}`}
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  className="washi-otp-box"
                  autoFocus={idx === 0}
                />
              ))}
            </div>
            <p style={{ margin: "10px 0 0", textAlign: "center", fontSize: 12.5, color: "var(--washi-ink-muted)" }}>
              Mã OTP có hiệu lực trong 5 phút. Hỗ trợ dán trực tiếp toàn bộ 6 số.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || fullOtp.length !== 6}
            className="washi-btn washi-btn-primary washi-btn-lg"
            style={{ width: "100%" }}
          >
            {loading ? (
              <>
                <RefreshCw size={15} style={{ animation: "spin 1s linear infinite" }} aria-hidden="true" />
                <span>Đang xác thực…</span>
              </>
            ) : (
              <>
                <ShieldCheck size={16} aria-hidden="true" />
                <span>Xác Minh &amp; Kích Hoạt Tài Khoản</span>
              </>
            )}
          </button>
        </form>

        <div className="washi-auth-footer">
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || resending}
            className="washi-btn washi-btn-outline washi-btn-sm"
            style={{ margin: "0 auto" }}
          >
            {resending
              ? "Đang gửi lại mã…"
              : cooldown > 0
                ? `Gửi lại mã sau ${cooldown}s`
                : "Gửi lại mã OTP mới"}
          </button>

          <Link
            to="/login"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              marginTop: 6,
            }}
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Quay lại cổng đăng nhập</span>
          </Link>
        </div>
      </section>
    </main>
  );
}

export default OtpVerification;
