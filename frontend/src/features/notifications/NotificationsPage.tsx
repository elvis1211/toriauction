import { Link } from "react-router-dom";
import { Bell, CheckCheck, ArrowUpRight } from "lucide-react";
import { useLab, useUser } from "../../lab/store";
import { date } from "../../lab/ui";
import { WashiBadge } from "../../shared/ui/WashiPrimitives";
import { WashiEmptyState } from "../../shared/ui/WashiStateViews";

export function NotificationsPage() {
  const { state, run, busy } = useLab();
  const u = useUser()!;
  const rows = (state.notifications ?? []).filter((n) => n.user === u.id);
  const unread = rows.filter((n) => !n.read);

  function resolveTarget(ref: string) {
    if (state.auctions.some((a) => a.id === ref)) return `/auctions/${ref}`;
    const matchedOrder = state.orders.find((o) => o.id === ref);
    if (matchedOrder) {
      if (matchedOrder.buyer === u.id) return `/orders/${ref}`;
      if (u.role === "SELLER") return "/seller?tab=orders";
      if (u.role === "STAFF") return "/staff";
      if (u.role === "ADMIN") return "/admin";
    }
    if (u.role === "SELLER") return "/seller";
    if (u.role === "STAFF") return "/staff";
    if (u.role === "ADMIN") return "/admin";
    return "/account/profile";
  }

  return (
    <main className="container section">
      <div className="washi-ops-banner" style={{ marginBottom: 24 }}>
        <div>
          <span className="washi-micro-label">TRUNG TÂM THÔNG BÁO</span>
          <h1>Thông báo của bạn</h1>
          <p>
            Cập nhật mới nhất về đơn hàng, phiên đấu giá, ký gửi và quyết định vận
            hành liên quan đến tài khoản.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <WashiBadge tone={unread.length > 0 ? "vermilion" : "neutral"} icon={<Bell size={13} aria-hidden="true" />}>
            {unread.length} chưa đọc / {rows.length} tổng số
          </WashiBadge>
        </div>
      </div>

      {!rows.length ? (
        <WashiEmptyState
          title="Chưa có thông báo mới"
          description="Khi có thay đổi về đơn hàng, phiên đấu giá hoặc hồ sơ của bạn, thông báo sẽ xuất hiện tại đây."
          action={
            <Link className="washi-btn washi-btn-primary washi-btn-sm" to={u.role === "SELLER" ? "/seller" : u.role === "STAFF" ? "/staff" : u.role === "ADMIN" ? "/admin" : "/products"}>
              Về khu vực chính
            </Link>
          }
        />
      ) : (
        <div className="washi-ledger-list">
          {rows.map((n) => (
            <section
              key={n.id}
              className="washi-ledger-item"
              style={{
                borderLeft: n.read ? "3px solid var(--washi-border)" : "3px solid var(--washi-vermilion)",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0, flex: "1 1 260px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <strong style={{ fontSize: 15, color: "var(--washi-ink)" }}>{n.title}</strong>
                  <WashiBadge tone={n.read ? "neutral" : "vermilion"}>
                    {n.read ? "Đã đọc" : "Mới"}
                  </WashiBadge>
                </div>
                <p style={{ margin: 0, fontSize: 13, color: "var(--washi-ink-secondary)" }}>
                  {date(n.at)} · Mã tham chiếu:{" "}
                  <span style={{ fontFamily: "var(--font-washi-mono)", fontWeight: 600 }}>
                    {n.reference}
                  </span>
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <Link
                  className="washi-btn washi-btn-outline washi-btn-sm"
                  to={resolveTarget(n.reference)}
                >
                  <span>Xem chi tiết</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
                {!n.read && (
                  <button
                    type="button"
                    className="washi-btn washi-btn-primary washi-btn-sm"
                    disabled={busy}
                    onClick={() =>
                      void run({ type: "notificationRead", id: n.id }).catch(() => {})
                    }
                  >
                    <CheckCheck size={14} aria-hidden="true" />
                    <span>Đánh dấu đã đọc</span>
                  </button>
                )}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}

export default NotificationsPage;
