import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { authApi } from "@/services/api/authApi";
import { policyApi, type PolicyDocumentDTO } from "@/services/api/policyApi";
import { Modal } from "@/lab/ui";
import { WashiField } from "../../../shared/ui/WashiPrimitives";

export function CommercialRegister({ role }: { role: "BUYER" | "SELLER" }) {
  const seller = role === "SELLER";
  const navigate = useNavigate();
  const [policies, setPolicies] = useState<PolicyDocumentDTO[]>([]);
  const [consents, setConsents] = useState<Record<string, string>>({});
  const [detail, setDetail] = useState<PolicyDocumentDTO>();
  const [policyState, setPolicyState] = useState<"loading" | "ready" | "error">("loading");
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    policyApi.getRegistrationPolicies(role).then(({ data }) => {
      if (!active) return;
      setPolicies(data ?? []);
      setPolicyState("ready");
    }).catch(() => {
      if (active) setPolicyState("error");
    });
    return () => { active = false; };
  }, [role, retry]);

  const available = policyState === "ready" && policies.length > 0
    && policies.every((p) => p.latestVersionTag && p.latestContentMd?.trim());
  const agreed = available && policies.every((p) => consents[p.policyCode] === p.latestVersionTag);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!agreed || busy) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== form.get("confirm")) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    const email = String(form.get("email")).trim().toLowerCase();
    setBusy(true);
    try {
      const register = seller ? authApi.registerSeller : authApi.registerBuyer;
      const response = await register({
        name: String(form.get("name")).trim(),
        email,
        password,
        acceptedTerms: true,
        policyVersions: consents,
      });
      if (response.success) navigate("/verify-otp?email=" + encodeURIComponent(email) + "&role=" + role);
      else setError(response.message || "Chưa thể đăng ký.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Chưa thể đăng ký. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="washi-auth-page" style={{ maxWidth: 620 }}>
      <Link
        to="/register"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          fontSize: 13.5,
          fontWeight: 600,
          color: "var(--washi-ink-secondary)",
          textDecoration: "none",
          marginBottom: 14,
        }}
      >
        <ArrowLeft size={15} aria-hidden="true" />
        <span>Quay lại chọn loại tài khoản</span>
      </Link>

      <div className="washi-auth-head">
        <span className="washi-micro-label">
          {seller ? "ĐĂNG KÝ NGƯỜI BÁN · SELLER" : "ĐĂNG KÝ NGƯỜI MUA · BUYER"}
        </span>
        <h1>Tạo tài khoản {seller ? "Người bán" : "Người mua"}</h1>
        <p>
          {seller
            ? "Xác minh email và danh tính KYC trước khi đăng bán hoặc gửi ký gửi đấu giá."
            : "Xác minh email để mua sắm trực tiếp và tham gia đấu giá."}
        </p>
      </div>

      <section className="washi-auth-card washi-auth-card-accent">
        <form className="washi-auth-form" onSubmit={submit}>
          <WashiField
            label={seller ? "Tên cửa hàng hoặc họ tên" : "Họ và tên"}
            htmlFor="reg-name"
            required
          >
            <input
              id="reg-name"
              name="name"
              autoComplete="name"
              required
              maxLength={150}
              className="washi-input"
            />
          </WashiField>

          <WashiField label="Email" htmlFor="reg-email" required>
            <input
              id="reg-email"
              type="email"
              name="email"
              autoComplete="email"
              required
              className="washi-input"
            />
          </WashiField>

          <WashiField label="Mật khẩu" htmlFor="reg-password" hint="Tối thiểu 8 ký tự." required>
            <input
              id="reg-password"
              type="password"
              name="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={100}
              required
              className="washi-input"
            />
          </WashiField>

          <WashiField label="Nhập lại mật khẩu" htmlFor="reg-confirm" required>
            <input
              id="reg-confirm"
              type="password"
              name="confirm"
              autoComplete="new-password"
              required
              className="washi-input"
            />
          </WashiField>

          <fieldset
            style={{
              display: "grid",
              gap: 10,
              padding: 16,
              margin: 0,
              borderRadius: "var(--washi-radius-sm)",
              border: "1px solid var(--washi-border)",
              background: "var(--washi-warm)",
            }}
          >
            <legend style={{ fontWeight: 700, fontSize: 13.5, padding: "0 6px", color: "var(--washi-ink)" }}>
              Điều khoản áp dụng
            </legend>
            {policyState === "loading" && <p role="status" style={{ margin: 0, fontSize: 13.5 }}>Đang tải điều khoản…</p>}
            {policyState === "error" && <p role="alert" style={{ margin: 0, fontSize: 13.5, color: "var(--washi-vermilion)" }}>Không thể tải điều khoản.</p>}
            {policyState === "ready" && !available && (
              <p role="status" style={{ margin: 0, fontSize: 13.5 }}>
                Một số điều khoản đang chờ công bố bản có hiệu lực. Đăng ký sẽ mở khi có đủ văn bản.
              </p>
            )}
            {policyState !== "loading" && (
              <div>
                <button
                  type="button"
                  className="text-button"
                  style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}
                  onClick={() => {
                    setConsents({});
                    setPolicyState("loading");
                    setRetry((n) => n + 1);
                  }}
                >
                  <RefreshCw size={13} aria-hidden="true" />
                  <span>Tải lại điều khoản</span>
                </button>
              </div>
            )}
            {policies.map((policy) => (
              <div
                key={policy.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  flexWrap: "wrap",
                  padding: "8px 10px",
                  background: "var(--washi-card)",
                  border: "1px solid var(--washi-border-subtle)",
                  borderRadius: "var(--washi-radius-sm)",
                }}
              >
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 500, color: "var(--washi-ink)", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    disabled={!policy.latestVersionTag || !policy.latestContentMd?.trim()}
                    checked={Boolean(consents[policy.policyCode]) && consents[policy.policyCode] === policy.latestVersionTag}
                    onChange={(e) =>
                      setConsents((old) => ({
                        ...old,
                        [policy.policyCode]: e.target.checked ? policy.latestVersionTag ?? "" : "",
                      }))
                    }
                  />
                  <span>{policy.title}</span>
                </label>
                {policy.latestContentMd && (
                  <button
                    className="text-button"
                    type="button"
                    style={{ fontSize: 13 }}
                    onClick={() => setDetail(policy)}
                    aria-label={"Đọc " + policy.title}
                  >
                    Đọc văn bản
                  </button>
                )}
              </div>
            ))}
          </fieldset>

          {error ? (
            <div className="washi-auth-notice washi-auth-notice-danger" role="alert">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            className="washi-btn washi-btn-primary washi-btn-lg button"
            style={{ width: "100%" }}
            disabled={!agreed || busy}
          >
            {busy ? "Đang đăng ký…" : "Đăng ký"}
          </button>
        </form>

        <div className="washi-auth-footer">
          <p style={{ margin: 0 }}>
            Đã có tài khoản?{" "}
            <Link to={seller ? "/login/seller" : "/login/buyer"}>
              Đăng nhập {seller ? "Người bán" : "Người mua"}
            </Link>
          </p>
        </div>
      </section>

      {detail && (
        <Modal title={detail.title} onClose={() => setDetail(undefined)}>
          <p className="washi-micro-label" style={{ display: "block", marginBottom: 10 }}>
            Phiên bản {detail.latestVersionTag}
          </p>
          <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: 14, lineHeight: 1.65 }}>
            {detail.latestContentMd}
          </div>
        </Modal>
      )}
    </main>
  );
}
