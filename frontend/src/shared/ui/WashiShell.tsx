import React, { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  ArrowUpRight,
  Clock3,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import type { User } from "../../lab/domain";
import { text } from "../../lab/ui";

export interface WashiShellProps {
  user?: User;
  count: number;
  unreadCount: number;
  canShop: boolean;
  sessionExpiredBanner?: React.ReactNode;
  onLogout: () => void;
  children?: React.ReactNode;
}

function getUserInitials(name?: string): string {
  if (!name) return "T";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "T";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getShortDisplayName(name?: string): string {
  if (!name) return "Tài khoản";
  const trimmed = name.trim();
  if (trimmed.length <= 18) return trimmed;
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length <= 2) return trimmed;
  return parts.slice(-2).join(" ");
}

function getMicroStatus(role?: User["role"]): { lead: string; detail: string } {
  if (role === "STAFF") {
    return {
      lead: "VẬN HÀNH & CSKH",
      detail: "MỌI QUYẾT ĐỊNH ĐỀU CÓ AUDIT LOG",
    };
  }
  if (role === "ADMIN") {
    return {
      lead: "QUẢN TRỊ HỆ THỐNG",
      detail: "GIÁM SÁT TOÀN DIỆN TORII",
    };
  }
  if (role === "SELLER") {
    return {
      lead: "KÊNH NGƯỜI BÁN",
      detail: "QUẢN LÝ KHO BÁN THƯỜNG & KÝ GỬI ĐẤU GIÁ",
    };
  }
  return {
    lead: "TORII MARKETPLACE",
    detail: "MỘT NƠI CHO NHỮNG ĐIỀU KHÁC BIỆT",
  };
}

export function WashiShell({
  user,
  count,
  unreadCount,
  canShop,
  sessionExpiredBanner,
  onLogout,
  children,
}: WashiShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const initialQuery =
    new URLSearchParams(location.search).get("q") ?? "";
  const [searchQuery, setSearchQuery] = useState(initialQuery);

  useEffect(() => {
    setMenuOpen(false);
    const nextQ = new URLSearchParams(location.search).get("q") ?? "";
    setSearchQuery(nextQ);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    const isAuctionContext = location.pathname.startsWith("/auctions");
    const targetBase = isAuctionContext ? "/auctions" : "/products";
    const destination = trimmed
      ? `${targetBase}?q=${encodeURIComponent(trimmed)}`
      : targetBase;
    setMenuOpen(false);
    navigate(destination);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? "washi-nav-link active" : "washi-nav-link";

  const isHelpRoute = location.pathname === "/help" || location.pathname === "/faq";
  const sellerTab = new URLSearchParams(location.search).get("tab");
  const isSellerCenterActive =
    location.pathname === "/seller" && sellerTab !== "finance";
  const isSellerFinanceActive =
    location.pathname === "/seller" && sellerTab === "finance";
  const isSellerProfileActive = location.pathname === "/seller/profile";

  const renderRoleNavLinks = (onNavigate?: () => void) => {
    if (!user) {
      return (
        <>
          <NavLink to="/products" className={navLinkClass} onClick={onNavigate}>
            Marketplace
          </NavLink>
          <NavLink to="/auctions" className={navLinkClass} onClick={onNavigate}>
            <span>Đấu giá</span>
            <span className="washi-live-dot" aria-hidden="true" />
          </NavLink>
          <NavLink
            to="/auction-rules"
            className={navLinkClass}
            onClick={onNavigate}
          >
            Quy chế Đấu giá
          </NavLink>
          <Link
            to="/help"
            className={isHelpRoute ? "washi-nav-link active" : "washi-nav-link"}
            aria-current={isHelpRoute ? "page" : undefined}
            onClick={onNavigate}
          >
            Trợ giúp
          </Link>
          <NavLink to="/about" className={navLinkClass} onClick={onNavigate}>
            Về Torii
          </NavLink>
        </>
      );
    }

    if (user.role === "BUYER") {
      return (
        <>
          <NavLink to="/products" className={navLinkClass} onClick={onNavigate}>
            Marketplace
          </NavLink>
          <NavLink to="/auctions" className={navLinkClass} onClick={onNavigate}>
            <span>Đấu giá</span>
            <span className="washi-live-dot" aria-hidden="true" />
          </NavLink>
          <NavLink
            to="/auction-rules"
            className={navLinkClass}
            onClick={onNavigate}
          >
            Quy chế
          </NavLink>
          <NavLink to="/orders" className={navLinkClass} onClick={onNavigate}>
            Đơn hàng
          </NavLink>
          <NavLink to="/wallet" className={navLinkClass} onClick={onNavigate}>
            Ví
          </NavLink>
          <NavLink
            to="/notifications"
            className={navLinkClass}
            onClick={onNavigate}
          >
            Thông báo ({unreadCount})
          </NavLink>
          <Link
            to="/help"
            className={isHelpRoute ? "washi-nav-link active" : "washi-nav-link"}
            aria-current={isHelpRoute ? "page" : undefined}
            onClick={onNavigate}
          >
            Trợ giúp
          </Link>
        </>
      );
    }

    if (user.role === "SELLER") {
      return (
        <>
          <Link
            to="/seller"
            className={isSellerCenterActive ? "washi-nav-link active" : "washi-nav-link"}
            aria-current={isSellerCenterActive ? "page" : undefined}
            onClick={onNavigate}
          >
            Kênh Người Bán
          </Link>
          <NavLink to="/products" className={navLinkClass} onClick={onNavigate}>
            Marketplace
          </NavLink>
          <NavLink to="/auctions" className={navLinkClass} onClick={onNavigate}>
            <span>Đấu giá</span>
            <span className="washi-live-dot" aria-hidden="true" />
          </NavLink>
          <Link
            to="/seller?tab=finance"
            className={isSellerFinanceActive ? "washi-nav-link active" : "washi-nav-link"}
            aria-current={isSellerFinanceActive ? "page" : undefined}
            onClick={onNavigate}
          >
            Ví &amp; Doanh thu
          </Link>
          <Link
            to="/seller/profile"
            className={isSellerProfileActive ? "washi-nav-link active" : "washi-nav-link"}
            aria-current={isSellerProfileActive ? "page" : undefined}
            onClick={onNavigate}
          >
            Hồ sơ Cửa hàng
          </Link>
          <NavLink
            to="/notifications"
            className={navLinkClass}
            onClick={onNavigate}
          >
            Thông báo ({unreadCount})
          </NavLink>
        </>
      );
    }

    if (user.role === "STAFF") {
      return (
        <>
          <NavLink to="/staff" className={navLinkClass} onClick={onNavigate}>
            Trung tâm Vận hành / CSKH
          </NavLink>
          <NavLink
            to="/notifications"
            className={navLinkClass}
            onClick={onNavigate}
          >
            Thông báo ({unreadCount})
          </NavLink>
          <NavLink to="/products" className={navLinkClass} onClick={onNavigate}>
            Xem Marketplace
          </NavLink>
          <NavLink to="/auctions" className={navLinkClass} onClick={onNavigate}>
            <span>Xem Đấu giá</span>
            <span className="washi-live-dot" aria-hidden="true" />
          </NavLink>
        </>
      );
    }

    return (
      <>
        <NavLink to="/admin" className={navLinkClass} onClick={onNavigate}>
          Bảng Quản trị
        </NavLink>
        <NavLink to="/staff" className={navLinkClass} onClick={onNavigate}>
          Trung tâm Staff
        </NavLink>
        <NavLink
          to="/notifications"
          className={navLinkClass}
          onClick={onNavigate}
        >
          Thông báo ({unreadCount})
        </NavLink>
        <NavLink to="/products" className={navLinkClass} onClick={onNavigate}>
          Xem Marketplace
        </NavLink>
        <NavLink to="/auctions" className={navLinkClass} onClick={onNavigate}>
          <span>Xem Đấu giá</span>
          <span className="washi-live-dot" aria-hidden="true" />
        </NavLink>
      </>
    );
  };

  const microStatus = getMicroStatus(user?.role);
  const searchPlaceholder = location.pathname.startsWith("/auctions")
    ? "Tìm đấu giá..."
    : "Tìm sản phẩm...";

  return (
    <div className="washi-shell" data-torii-theme="washi">
      <a className="washi-skip-link" href="#main">
        Đến nội dung chính
      </a>

      <div className="washi-micro-bar">
        <div className="washi-micro-bar-inner">
          <div className="washi-micro-status">
            <span className="washi-micro-dot" aria-hidden="true" />
            <span className="washi-micro-lead">{microStatus.lead}</span>
            <span className="washi-micro-sep" aria-hidden="true">
              |
            </span>
            <span>{microStatus.detail}</span>
          </div>
        </div>
      </div>

      <header className="washi-header">
        <div className="washi-header-inner">
          <div className="washi-header-left">
            <Link to="/" className="washi-brand" aria-label="Torii trang chủ">
              <span className="washi-brand-mark" aria-hidden="true">
                鳥居
              </span>
              <span className="washi-brand-copy">
                <span className="washi-brand-wordmark">TORII</span>
                <span className="washi-brand-sub">
                  SÀN GIAO DỊCH &amp; ĐẤU GIÁ
                </span>
              </span>
            </Link>

            <nav className="washi-nav" aria-label="Điều hướng chính">
              {renderRoleNavLinks()}
            </nav>
          </div>

          <div className="washi-header-right">
            <form
              className="washi-search-form"
              role="search"
              onSubmit={handleSearchSubmit}
            >
              <Search
                size={15}
                className="washi-search-icon"
                aria-hidden="true"
              />
              <input
                type="search"
                className="washi-search-input"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
              />
            </form>

            {canShop ? (
              <Link
                className="washi-cart-link"
                to="/cart"
                aria-label={`Giỏ hàng, ${count} sản phẩm`}
              >
                <ShoppingBag size={20} aria-hidden="true" />
                <span className="washi-cart-count">{count}</span>
              </Link>
            ) : null}

            {user ? (
              <>
                <Link
                  className="washi-user-link"
                  to="/account/profile"
                  aria-label={`Hồ sơ của ${user.name}`}
                >
                  <span className="washi-user-meta">
                    <span className="washi-user-name">
                      {getShortDisplayName(user.name)}
                    </span>
                    <span className="washi-user-role">{text(user.role)}</span>
                  </span>
                  <span className="washi-avatar" aria-hidden="true">
                    {getUserInitials(user.name)}
                  </span>
                </Link>
                <button
                  type="button"
                  className="washi-icon-btn"
                  aria-label="Đăng xuất"
                  onClick={onLogout}
                >
                  <LogOut size={16} aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <Link className="washi-login-link" to="/login">
                  Đăng nhập
                </Link>
                <Link className="washi-register-cta" to="/register">
                  <span>Tham gia Torii</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </>
            )}

            <button
              type="button"
              className="washi-icon-btn washi-mobile-toggle"
              aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
              aria-expanded={menuOpen}
              aria-controls="washi-mobile-drawer"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? (
                <X size={18} aria-hidden="true" />
              ) : (
                <Menu size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {menuOpen ? (
          <div id="washi-mobile-drawer" className="washi-mobile-drawer">
            <form
              className="washi-search-form"
              role="search"
              onSubmit={handleSearchSubmit}
            >
              <Search
                size={15}
                className="washi-search-icon"
                aria-hidden="true"
              />
              <input
                type="search"
                className="washi-search-input"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
              />
            </form>
            <nav
              className="washi-mobile-nav-list"
              aria-label="Điều hướng di động"
            >
              {renderRoleNavLinks(() => setMenuOpen(false))}
              {!user ? (
                <Link
                  to="/register"
                  className="washi-btn washi-btn-primary washi-btn-md washi-drawer-register-cta"
                  onClick={() => setMenuOpen(false)}
                >
                  <span>Tham gia Torii</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              ) : null}
            </nav>
          </div>
        ) : null}
      </header>

      {sessionExpiredBanner}

      <div id="main" className="washi-main" tabIndex={-1}>
        <Outlet />
      </div>

      {/^(?:\/staff|\/admin)(?:\/|$)/.test(location.pathname) ? (
        <footer className="washi-operations-footer">
          <span>TORII · Không gian vận hành</span>
          <nav aria-label="Chính sách và trợ giúp vận hành">
            <Link to="/policies">Chính sách &amp; Điều khoản</Link>
            <Link to="/auction-rules">Quy chế Đấu giá</Link>
            <Link to="/help">Trợ giúp</Link>
          </nav>
        </footer>
      ) : <>
      <div className="washi-trust-strip">
        <div className="washi-trust-inner">
          <span className="washi-trust-item">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Kiểm duyệt trước khi niêm yết</span>
          </span>
          <span className="washi-trust-item">
            <Wallet size={16} aria-hidden="true" />
            <span>Thanh toán minh bạch</span>
          </span>
          <span className="washi-trust-item">
            <Truck size={16} aria-hidden="true" />
            <span>Theo dõi vận chuyển</span>
          </span>
          <span className="washi-trust-item">
            <Clock3 size={16} aria-hidden="true" />
            <span>Hậu mãi trong 7 ngày</span>
          </span>
        </div>
      </div>

      <footer className="washi-footer">
        <div className="washi-footer-inner">
          <div>
            <Link to="/" className="washi-footer-brand-row">
              <span className="washi-footer-kanji" aria-hidden="true">
                鳥居
              </span>
              <span className="washi-footer-wordmark">TORII</span>
            </Link>
            <p className="washi-footer-desc">
              Nơi giá trị tìm thấy người trân trọng. Sàn giao dịch và đấu giá
              minh bạch kết nối người mua và người bán trên nhiều danh mục sản
              phẩm được kiểm duyệt.
            </p>
            <div className="washi-footer-meta">
              <span>TORII | 鳥居 · VIỆT NAM · 2026</span>
            </div>
          </div>

          <div>
            <h4 className="washi-footer-col-title">Khám phá</h4>
            <div className="washi-footer-links">
              <Link to="/products">Marketplace</Link>
              <Link to="/auctions">Phiên đấu giá</Link>
              <Link to="/auction-rules">Quy chế Đấu giá</Link>
              <Link to="/policies">Chính sách và điều khoản</Link>
              <Link to="/help">Cẩm nang &amp; FAQ</Link>
              <Link to="/about">Về Torii</Link>
            </div>
          </div>

          <div>
            <h4 className="washi-footer-col-title">Cổng Truy Cập</h4>
            <div className="washi-footer-links">
              <Link to="/login/buyer">Cổng Người Mua</Link>
              <Link to="/login/seller">Cổng Người Bán</Link>
              <Link to="/internal/login">Cổng Nội Bộ (Staff &amp; Admin)</Link>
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
                  <Link to="/seller?tab=finance">Ví &amp; Doanh thu</Link>
                </>
              ) : (
                <>
                  <Link to="/orders">Đơn hàng</Link>
                  <Link to="/wallet">Ví Torii</Link>
                </>
              )}
            </div>
          </div>
        </div>
      </footer>
      </>}

      {children}
    </div>
  );
}
