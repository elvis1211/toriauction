import React from "react";
import { Link } from "react-router-dom";
import {
  ShieldAlert,
  Compass,
  Clock3,
  AlertTriangle,
  Inbox,
  Loader2,
  ArrowRight,
  RotateCcw,
} from "lucide-react";

/**
 * Shared Warm Washi state views (F03 Forbidden, F04 Not Found, F05 Session Expired,
 * plus reusable Empty / Error / Loading states).
 */

export interface ForbiddenStateProps {
  reason: string;
  homeTo: string;
  homeLabel?: string;
}

export function ForbiddenState({
  reason,
  homeTo,
  homeLabel = "Về khu vực của tôi",
}: ForbiddenStateProps) {
  return (
    <main className="washi-container washi-state-page">
      <section className="washi-state-card empty" role="alert">
        <div className="washi-state-icon washi-state-icon-danger" aria-hidden="true">
          <ShieldAlert size={28} />
        </div>
        <span className="washi-state-code">403 · FORBIDDEN</span>
        <h1 className="washi-state-title">Không có quyền truy cập</h1>
        <p className="washi-state-desc">{reason}</p>
        <div className="washi-state-actions">
          <Link className="washi-btn washi-btn-primary washi-btn-md" to={homeTo}>
            <span>{homeLabel}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link className="washi-btn washi-btn-outline washi-btn-md" to="/products">
            Xem Marketplace
          </Link>
        </div>
      </section>
    </main>
  );
}

export function NotFoundState() {
  return (
    <main className="washi-container washi-state-page">
      <section className="washi-state-card empty">
        <div className="washi-state-icon washi-state-icon-warm" aria-hidden="true">
          <Compass size={28} />
        </div>
        <span className="washi-state-code">404 · NOT FOUND</span>
        <h1 className="washi-state-title">Trang này chưa có trên Torii</h1>
        <p className="washi-state-desc">
          Đường dẫn bạn truy cập không tồn tại hoặc đã được chuyển sang địa chỉ mới.
        </p>
        <div className="washi-state-actions">
          <Link className="washi-btn washi-btn-primary washi-btn-md" to="/">
            <span>Về trang chủ</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link className="washi-btn washi-btn-outline washi-btn-md" to="/products">
            Khám phá Marketplace
          </Link>
          <Link className="washi-btn washi-btn-ghost washi-btn-md" to="/help">
            Trung tâm Trợ giúp
          </Link>
        </div>
      </section>
    </main>
  );
}

export interface SessionExpiredNoticeProps {
  loginTo?: string;
  onDismiss?: () => void;
  inline?: boolean;
}

export function SessionExpiredNotice({
  loginTo = "/login",
  onDismiss,
  inline = false,
}: SessionExpiredNoticeProps) {
  return (
    <div
      className={inline ? "washi-session-inline" : "washi-session-banner"}
      role="alert"
    >
      <div className="washi-session-inner">
        <div className="washi-session-copy">
          <Clock3 size={18} className="washi-session-icon" aria-hidden="true" />
          <div>
            <strong>Phiên đăng nhập đã hết hạn.</strong>{" "}
            <span>
              Vui lòng đăng nhập lại để tiếp tục thao tác an toàn với tài khoản của bạn.
            </span>
          </div>
        </div>
        <div className="washi-session-actions">
          <Link className="washi-btn washi-btn-primary washi-btn-sm" to={loginTo}>
            Đăng nhập lại
          </Link>
          {onDismiss ? (
            <button
              type="button"
              className="washi-btn washi-btn-ghost washi-btn-sm"
              onClick={onDismiss}
            >
              Đóng
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export interface WashiErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function WashiErrorState({
  title = "Không thể tải dữ liệu",
  message,
  onRetry,
  retryLabel = "Thử lại",
}: WashiErrorStateProps) {
  return (
    <div className="washi-inline-state washi-inline-state-danger" role="alert">
      <AlertTriangle size={20} aria-hidden="true" />
      <div className="washi-inline-state-copy">
        <strong>{title}</strong>
        <p>{message}</p>
      </div>
      {onRetry ? (
        <button
          type="button"
          className="washi-btn washi-btn-outline washi-btn-sm"
          onClick={onRetry}
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>{retryLabel}</span>
        </button>
      ) : null}
    </div>
  );
}

export interface WashiEmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function WashiEmptyState({
  title,
  description,
  action,
}: WashiEmptyStateProps) {
  return (
    <div className="washi-empty-box">
      <Inbox size={26} aria-hidden="true" />
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {action ? <div className="washi-empty-action">{action}</div> : null}
    </div>
  );
}

export function WashiLoadingState({
  label = "Đang tải dữ liệu…",
}: {
  label?: string;
}) {
  return (
    <div className="washi-loading-box" role="status">
      <Loader2
        size={18}
        aria-hidden="true"
        style={{ animation: "spin 1s linear infinite" }}
      />
      <span>{label}</span>
    </div>
  );
}
