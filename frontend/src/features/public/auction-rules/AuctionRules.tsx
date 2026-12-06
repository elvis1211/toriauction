import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { policyApi } from "@/services/api/policyApi";
import { useUser } from "@/lab/store";
import { PlatformPolicies } from "../policies/PlatformPolicies";

function AuctionConsent({ version }: { version: string }) {
  const [message, setMessage] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <section className="washi-ops-card" style={{ maxWidth: "78ch" }}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!agreed || busy) return;
          setBusy(true);
          try {
            await policyApi.acceptPolicy({
              policyCode: "AUCTION_RULES",
              versionTag: version,
              acceptanceContext: "AUCTION_RULES_PAGE",
            });
            setMessage("Đã lưu chấp thuận quy chế đấu giá.");
            setAgreed(false);
          } catch {
            setMessage("Không thể lưu chấp thuận. Tải lại trang để xem phiên bản mới nhất.");
          } finally {
            setBusy(false);
          }
        }}
        style={{ display: "flex", flexDirection: "column", gap: 14 }}
      >
        <label style={{ display: "inline-flex", alignItems: "center", gap: 10, cursor: "pointer", fontSize: 14, fontWeight: 500 }}>
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          <span>Tôi đồng ý quy chế đấu giá phiên bản {version}</span>
        </label>
        <div>
          <button
            type="submit"
            className="washi-btn washi-btn-primary washi-btn-md button"
            disabled={!agreed || busy}
          >
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>{busy ? "Đang lưu…" : "Lưu chấp thuận"}</span>
          </button>
        </div>
      </form>
      {message && (
        <p role="status" className="washi-auth-notice washi-auth-notice-success" style={{ marginTop: 12, marginBottom: 0 }}>
          {message}
        </p>
      )}
    </section>
  );
}

export function AuctionRules() {
  const user = useUser();
  return (
    <>
      <PlatformPolicies
        defaultPolicyCode="AUCTION_RULES"
        renderAfterPolicy={(policy) =>
          user?.role === "BUYER" && policy.policyCode === "AUCTION_RULES" && policy.latestVersionTag ? (
            <AuctionConsent key={policy.latestVersionTag} version={policy.latestVersionTag} />
          ) : null
        }
      />
      <div className="washi-editorial-page" style={{ paddingTop: 0 }}>
        <div>
          <Link to="/auctions" className="washi-btn washi-btn-outline washi-btn-md">
            <span>Xem các phiên đấu giá</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </>
  );
}
