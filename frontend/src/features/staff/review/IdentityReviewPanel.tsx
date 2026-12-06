import { useState } from "react";
import { useLab } from "../../../lab/store";
import type { User } from "../../../lab/domain";
import { date } from "../../../lab/ui";
import { WashiField } from "../../../shared/ui/WashiPrimitives";

export function IdentityReviewPanel({ user }: { user: User }) {
  const { run, busy } = useLab();
  const [reason, setReason] = useState("");
  const p = user.identityProfile;

  return (
    <section className="washi-ops-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div>
        <h3 style={{ margin: "0 0 4px", fontSize: 16 }}>{user.name}</h3>
        <p style={{ margin: 0, fontSize: 13, fontFamily: "var(--font-washi-mono)" }}>
          {user.email}
        </p>
      </div>
      {p ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <p style={{ margin: 0, fontSize: 13.5 }}>
            <strong>{p.fullName}</strong> · {p.address} ·{" "}
            <span style={{ fontFamily: "var(--font-washi-mono)" }}>{p.document}</span>
          </p>
          <p style={{ margin: 0, fontSize: 12.5, color: "var(--washi-ink-muted)" }}>
            Gửi lúc: {date(p.submitted)}
          </p>
          <img
            className="evidence"
            src={p.evidence}
            alt="Hồ sơ xác minh danh tính"
            style={{
              maxWidth: "100%",
              maxHeight: 240,
              objectFit: "contain",
              borderRadius: "var(--washi-radius-sm)",
              border: "1px solid var(--washi-border)",
              background: "var(--washi-warm)",
            }}
          />
        </div>
      ) : (
        <p className="notice" style={{ margin: 0 }}>
          Hồ sơ cũ chưa có chứng cứ. Trả hồ sơ để bổ sung.
        </p>
      )}
      <WashiField label="Lý do quyết định" htmlFor={`kyc-reason-${user.id}`} required>
        <textarea
          id={`kyc-reason-${user.id}`}
          required
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="washi-textarea"
          placeholder="Nhập căn cứ phê duyệt hoặc lý do yêu cầu bổ sung…"
        />
      </WashiField>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {[true, false].map((approve) => (
          <button
            type="button"
            key={String(approve)}
            className={approve ? "washi-btn washi-btn-primary washi-btn-sm" : "washi-btn washi-btn-outline washi-btn-sm"}
            disabled={busy || !reason.trim() || (approve && !p)}
            onClick={() =>
              void run({
                type: "identityReview",
                user: user.id,
                approve,
                reason,
              }).catch(() => {})
            }
          >
            {approve ? "Duyệt Seller" : "Trả hồ sơ"}
          </button>
        ))}
      </div>
    </section>
  );
}
