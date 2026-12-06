import { useEffect, useState } from "react";
import { NavLink, Link, Outlet, useLocation, Navigate } from "react-router-dom";
import type { Role, StaffGroup } from "./domain";
import { useLab, useUser } from "./store";
import { text } from "./ui";
import { isWashiRoute } from "../shared/theme/washiScope";
import { WashiShell } from "../shared/ui/WashiShell";
import {
  ForbiddenState,
  SessionExpiredNotice,
} from "../shared/ui/WashiStateViews";
import {
  ArrowUpRight,
  ShoppingBag,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  Truck,
  Wallet,
  Clock3,
} from "lucide-react";
const home: Record<Role, string> = {
  BUYER: "/products",
  SELLER: "/seller",
  STAFF: "/staff",
  ADMIN: "/admin",
};
export function Guard({ roles, group }: { roles: Role[]; group?: StaffGroup }) {
  const user = useUser(),
    loc = useLocation();
  if (!user && (loc.pathname === "/checkout/vnpay-return" || loc.pathname === "/buyer/payment/vnpay-return")) {
    return <Navigate to="/login/buyer" state={{ vnpayReturnSearch: loc.search }} replace />;
  }
  if (!user)
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(loc.pathname + loc.search + loc.hash)}`}
        replace
      />
    );
  const userRoles = Array.isArray(user.roles) && user.roles.length > 0 ? user.roles : [user.role];
  const hasRole = roles.some((r) => userRoles.includes(r));
  if (!hasRole || (group && !userRoles.includes("ADMIN") && !user.groups?.includes(group)))
    return (
      <ForbiddenState
        reason={
          group
            ? "Tài khoản chưa được cấp quyền cho khu vực chuyên môn này."
            : "Khu vực này dành cho " + roles.map(text).join(", ") + "."
        }
        homeTo={home[user.role] ?? "/products"}
      />
    );
  return <Outlet />;
}
export function Shell() {
  const location = useLocation();
  const { state, run, sessionExpired, clearSessionExpired } = useLab(),
    user = useUser(),
    [menu, setMenu] = useState(false);
  useEffect(() => {
    setMenu(false);
  }, [location.pathname, location.search]);
  useEffect(() => {
    if (!menu) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menu]);
  const count = Object.values(state.carts[user?.id ?? ""] ?? {}).reduce(
    (a, b) => a + b,
    0,
  );
  const unreadCount = (state.notifications ?? []).filter(
    (n) => n.user === user?.id && !n.read,
  ).length;
  const canShop = !user || user.role === "BUYER";
  if (location.pathname === "/")
    return (
      <div id="main">
        <Outlet />
      </div>
    );
  if (isWashiRoute(location.pathname)) {
    const expiredLoginTo = `/login?expired=1&next=${encodeURIComponent(location.pathname + location.search + location.hash)}`;
    return (
      <WashiShell
        user={user}
        count={count}
        unreadCount={unreadCount}
        canShop={canShop}
        sessionExpiredBanner={
          sessionExpired ? (
            <SessionExpiredNotice
              loginTo={expiredLoginTo}
              onDismiss={clearSessionExpired}
            />
          ) : null
        }
        onLogout={() => {
          void run({ type: "logout" }).catch(() => {});
        }}
      />
    );
  }
  return (
    <>
      <a className="skip-link" href="#main">
        Đến nội dung chính
      </a>
      <div className="announcement">
        <span>
          {user?.role === "STAFF"
            ? "KHÔNG GIAN VẬN HÀNH & CSKH · MỌI QUYẾT ĐỊNH ĐỀU CÓ AUDIT LOG"
            : user?.role === "ADMIN"
              ? "KHÔNG GIAN QUẢN TRỊ HỆ THỐNG · GIÁM SÁT TOÀN DIỆN TORII"
              : user?.role === "SELLER"
                ? "KÊNH NGƯỜI BÁN TORII · QUẢN LÝ KHO BÁN THƯỜNG & KÝ GỬI ĐẤU GIÁ"
                : "MỘT NƠI CHO NHỮNG ĐIỀU KHÁC BIỆT."}
        </span>
      </div>
      <header className="site-header">
        <div className="nav-inner">
          <Link to="/" className="brand" aria-label="Torii trang chủ">
            <span className="brand-symbol">n</span>
            <span>
              torii<span className="brand-period">.</span>
            </span>
          </Link>
          <nav
            className={menu ? "main-nav open" : "main-nav"}
            aria-label="Điều hướng chính"
            onClick={async () => setMenu(false)}
          >
            {!user && (
              <>
                <NavLink to="/products">Marketplace</NavLink>
                <NavLink to="/auctions">
                  Đấu giá <span className="live-dot" />
                </NavLink>
                <NavLink to="/auction-rules">Quy chế Đấu giá</NavLink>
                <NavLink to="/help">Trợ giúp</NavLink>
                <NavLink to="/about">Về Torii</NavLink>
              </>
            )}
            {user?.role === "BUYER" && (
              <>
                <NavLink to="/products">Marketplace</NavLink>
                <NavLink to="/auctions">
                  Đấu giá <span className="live-dot" />
                </NavLink>
                <NavLink to="/auction-rules">Quy chế</NavLink>
                <NavLink to="/orders">Đơn hàng</NavLink>
                <NavLink to="/wallet">Ví</NavLink>
                <NavLink to="/notifications">
                  Thông báo ({unreadCount})
                </NavLink>
                <NavLink to="/help">Trợ giúp</NavLink>
              </>
            )}
            {user?.role === "SELLER" && (
              <>
                <NavLink to="/seller">Kênh Người Bán</NavLink>
                <NavLink to="/products">Marketplace</NavLink>
                <NavLink to="/auctions">
                  Đấu giá <span className="live-dot" />
                </NavLink>
                <NavLink to="/seller?tab=finance">Ví &amp; Doanh thu</NavLink>
                <NavLink to="/seller/profile">Hồ sơ Cửa hàng</NavLink>
                <NavLink to="/notifications">
                  Thông báo ({unreadCount})
                </NavLink>
              </>
            )}
            {user?.role === "STAFF" && (
              <>
                <NavLink to="/staff">Trung tâm Vận hành / CSKH</NavLink>
                <NavLink to="/notifications">
                  Thông báo ({unreadCount})
                </NavLink>
                <NavLink to="/products">Xem Marketplace</NavLink>
                <NavLink to="/auctions">
                  Xem Đấu giá <span className="live-dot" />
                </NavLink>
              </>
            )}
            {user?.role === "ADMIN" && (
              <>
                <NavLink to="/admin">Bảng Quản trị</NavLink>
                <NavLink to="/notifications">
                  Thông báo ({unreadCount})
                </NavLink>
                <NavLink to="/products">Xem Marketplace</NavLink>
                <NavLink to="/auctions">
                  Xem Đấu giá <span className="live-dot" />
                </NavLink>
              </>
            )}
          </nav>
          <div className="nav-actions">
            {user ? (
              <>
                <Link className="account-link" to="/account/profile">
                  <span className={`role-pill role-${user.role.toLowerCase()}`}>
                    {text(user.role)}
                  </span>
                  <span className="account-name">{user.name.split(" ")[0]} · Hồ sơ</span>
                </Link>
                <button
                  className="icon-button"
                  aria-label="Đăng xuất"
                  onClick={async () =>
                    void run({ type: "logout" }).catch(() => {})
                  }
                >
                  <LogOut size={17} />
                </button>
              </>
            ) : (
              <Link className="login-link" to="/login">
                Đăng nhập
              </Link>
            )}
            {canShop && (
              <Link
                className="cart-link"
                to="/cart"
                aria-label={`Giỏ hàng, ${count} sản phẩm`}
              >
                <ShoppingBag size={20} />
                <span>{count}</span>
              </Link>
            )}
            {!user && (
              <Link to="/register" className="button small nav-register">
                Tham gia Torii <ArrowUpRight size={15} />
              </Link>
            )}
            <button
              className="icon-button mobile-menu"
              aria-label="Mở menu"
              aria-expanded={menu}
              onClick={async () => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <div id="main" tabIndex={-1}>
        <Outlet />
      </div>
      <div className="trust-strip">
        <span>
          <ShieldCheck /> Kiểm duyệt trước khi niêm yết
        </span>
        <span>
          <Wallet /> Thanh toán minh bạch
        </span>
        <span>
          <Truck /> Theo dõi vận chuyển
        </span>
        <span>
          <Clock3 /> Hậu mãi trong 7 ngày
        </span>
      </div>
      <footer className="site-footer">
        <div>
          <Link className="brand" to="/">
            torii.
          </Link>
          <p>Nơi giá trị tìm thấy người trân trọng.</p>
          <small>TORII | 鳥居 · VIỆT NAM · 2026</small>
        </div>
        <div>
          <h4>Khám phá</h4>
          <Link to="/products">Marketplace</Link>
          <Link to="/auctions">Phiên đấu giá</Link>
          <Link to="/auction-rules">Quy chế Đấu giá</Link>
          <Link to="/policies">Chính sách và điều khoản</Link>
          <Link to="/help">Cẩm nang & FAQ</Link>
          <Link to="/about">Về Torii</Link>
        </div>
        <div>
          <h4>Cổng Truy Cập</h4>
          <Link to="/login/buyer">Cổng Người Mua</Link>
          <Link to="/login/seller">Cổng Người Bán</Link>
          <Link to="/internal/login">Cổng Nội Bộ (Staff & Admin)</Link>
          <Link to="/account/profile">Hồ sơ cá nhân</Link>
          {user?.role === "STAFF" ? (
            <>
              <Link to="/staff">Trung tâm Vận hành</Link>
              <Link to="/notifications">Thông báo hệ thống</Link>
            </>
          ) : user?.role === "ADMIN" ? (
            <>
              <Link to="/admin">Bảng Quản trị</Link>
              <Link to="/notifications">Thông báo hệ thống</Link>
            </>
          ) : user?.role === "SELLER" ? (
            <>
              <Link to="/seller">Kênh Người Bán</Link>
              <Link to="/seller?tab=finance">Ví & Doanh thu</Link>
            </>
          ) : (
            <>
              <Link to="/orders">Đơn hàng</Link>
              <Link to="/wallet">Ví Torii</Link>
            </>
          )}
        </div>
      </footer>
    </>
  );
}
