import { useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Gavel,
  Warehouse,
  Headphones,
  Landmark,
  Lock,
  UserCircle2,
  ShieldCheck,
} from "lucide-react";
import { useUser } from "../../lab/store";
import type { StaffGroup } from "../../lab/domain";
import { mapStaffGroupLabel } from "../../shared/presentation/statusMapper";

export type StaffTabId = "review" | "auction" | "operations" | "support" | "finance";

export const STAFF_NAV_ITEMS: Array<{
  id: StaffTabId;
  label: string;
  shortLabel: string;
  path: string;
  group: StaffGroup;
}> = [
  { id: "review", label: "Kiểm duyệt & KYC", shortLabel: "Review", path: "/staff/review", group: "REVIEW" },
  { id: "auction", label: "Ký gửi & Đấu giá", shortLabel: "Auction", path: "/staff/auction", group: "AUCTION" },
  { id: "operations", label: "Kho vận & Lưu ký", shortLabel: "Operations", path: "/staff/operations", group: "OPERATIONS" },
  { id: "support", label: "CSKH & Khiếu nại", shortLabel: "Support", path: "/staff/support", group: "SUPPORT" },
  { id: "finance", label: "Tài chính & Đối soát", shortLabel: "Finance", path: "/staff/finance", group: "FINANCE" },
];

function groupIcon(id: StaffTabId) {
  switch (id) {
    case "review":
      return <ClipboardCheck size={16} aria-hidden="true" />;
    case "auction":
      return <Gavel size={16} aria-hidden="true" />;
    case "operations":
      return <Warehouse size={16} aria-hidden="true" />;
    case "support":
      return <Headphones size={16} aria-hidden="true" />;
    case "finance":
      return <Landmark size={16} aria-hidden="true" />;
  }
}

export interface StaffWorkspaceLayoutProps {
  activeTab: StaffTabId;
  onSelectTab?: (tab: StaffTabId) => void;
  children: ReactNode;
}

export function StaffWorkspaceLayout({
  activeTab,
  onSelectTab,
  children,
}: StaffWorkspaceLayoutProps) {
  const u = useUser();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const isAdmin = u?.role === "ADMIN" || u?.roles?.includes("ADMIN");
  const staffGroups: StaffGroup[] =
    u?.groups && u.groups.length > 0
      ? u.groups
      : isAdmin
        ? ["REVIEW", "AUCTION", "OPERATIONS", "SUPPORT", "FINANCE"]
        : [];
  const activeNavItem = STAFF_NAV_ITEMS.find((item) => item.id === activeTab);

  return (
    <div className="washi-ops-shell">
      <aside
        className={`washi-ops-sidebar ${mobileNavOpen ? "" : "is-collapsed"}`}
        aria-label="Điều hướng phân hệ Staff"
      >
        <button
          type="button"
          className="washi-ops-sidebar-toggle"
          aria-expanded={mobileNavOpen}
          onClick={() => setMobileNavOpen((open) => !open)}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            {activeNavItem ? groupIcon(activeNavItem.id) : null}
            <span>Phân hệ: {activeNavItem?.label ?? "Vận hành Staff"}</span>
          </span>
          {mobileNavOpen ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </button>

        <div className="washi-ops-sidebar-collapsible" style={{ display: mobileNavOpen ? "flex" : undefined, flexDirection: "column", gap: 14 }}>
        <div>
          <p className="washi-ops-sidebar-title">KHÔNG GIAN VẬN HÀNH STAFF</p>
          <p style={{ margin: "6px 0 0", fontSize: 12.5, color: "var(--washi-ink-muted)" }}>
            5 khối nghiệp vụ tách bạch quyền hạn theo vai trò.
          </p>
        </div>

        <nav className="washi-ops-nav" aria-label="Các khối nghiệp vụ Staff">
          {STAFF_NAV_ITEMS.map((item) => {
            const hasAccess = Boolean(isAdmin || staffGroups.includes(item.group));
            const isActive = activeTab === item.id;

            if (!hasAccess) {
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled
                  className="washi-ops-nav-item locked"
                  title={`Yêu cầu nhóm quyền ${mapStaffGroupLabel(item.group).title}`}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    {groupIcon(item.id)}
                    <span>{item.label}</span>
                  </span>
                  <Lock size={13} aria-hidden="true" />
                </button>
              );
            }

            if (onSelectTab) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={isActive ? "washi-ops-nav-item active" : "washi-ops-nav-item"}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    {groupIcon(item.id)}
                    <span>{item.label}</span>
                  </span>
                </button>
              );
            }

            return (
              <NavLink
                key={item.id}
                to={item.path}
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive: routeActive }) =>
                  routeActive || isActive ? "washi-ops-nav-item active" : "washi-ops-nav-item"
                }
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  {groupIcon(item.id)}
                  <span>{item.label}</span>
                </span>
              </NavLink>
            );
          })}
        </nav>

        <div
          style={{
            paddingTop: 12,
            borderTop: "1px solid var(--washi-border-subtle)",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <span className="washi-micro-label" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <ShieldCheck size={13} aria-hidden="true" />
            <span>Nhóm quyền hiệu lực</span>
          </span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {staffGroups.length > 0 ? (
              staffGroups.map((g) => (
                <span key={g} className="washi-badge washi-badge-neutral" style={{ fontSize: 11 }}>
                  {mapStaffGroupLabel(g).title}
                </span>
              ))
            ) : (
              <span style={{ fontSize: 12, color: "var(--washi-ink-muted)" }}>
                Chưa có nhóm quyền chuyên môn
              </span>
            )}
          </div>
          <Link
            to="/staff/profile"
            className="washi-btn washi-btn-outline washi-btn-sm"
            style={{ width: "100%", justifyContent: "center", marginTop: 4 }}
          >
            <UserCircle2 size={14} aria-hidden="true" />
            <span>Hồ sơ &amp; lịch sử tác nghiệp</span>
          </Link>
        </div>
        </div>
      </aside>

      <div className="washi-ops-main">{children}</div>
    </div>
  );
}
