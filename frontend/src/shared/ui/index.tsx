import React, { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ChevronRight,
  Eye,
  EyeOff,
  Inbox,
  Loader2,
  X,
} from "lucide-react";
import { useModalLifecycle } from "./useModalLifecycle";
import type { StatusVisual } from "../presentation/statusMapper";


export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  icon?: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  children,
  className = "",
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`ak-btn ak-btn-${variant} ak-btn-${size} ${className}`.trim()}
      {...rest}
    >
      {loading ? <Loader2 size={15} className="spin" style={{ animation: "spin 1s linear infinite" }} /> : icon}
      <span>{children}</span>
    </button>
  );
}

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
  className = "",
}: FormFieldProps) {
  return (
    <div className={`ak-field ${className}`.trim()}>
      <label className="ak-field-label" htmlFor={htmlFor}>
        <span>{label}</span>
        {required && <span className="ak-field-required" aria-hidden="true">*</span>}
      </label>
      {children}
      {error ? (
        <span className="ak-field-error" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="ak-field-hint">{hint}</span>
      ) : null}
    </div>
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className = "", ...props }, ref) => (
    <input ref={ref} className={`ak-input ${className}`.trim()} {...props} />
  )
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className = "", ...props }, ref) => (
    <textarea ref={ref} className={`ak-textarea ${className}`.trim()} {...props} />
  )
);
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className = "", children, ...props }, ref) => (
    <select ref={ref} className={`ak-select ${className}`.trim()} {...props}>
      {children}
    </select>
  )
);
Select.displayName = "Select";

export function PasswordInput(
  props: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">
) {
  const [visible, setVisible] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={`ak-input ${props.className || ""}`.trim()}
        style={{ paddingRight: 42, ...(props.style || {}) }}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        style={{
          position: "absolute",
          right: 8,
          top: "50%",
          transform: "translateY(-50%)",
          background: "transparent",
          border: "none",
          padding: 6,
          color: "var(--washi-ink-secondary, #59413E)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

export function StatusBadge({
  visual,
  className = "",
}: {
  visual: StatusVisual;
  className?: string;
}) {
  return (
    <span
      className={`ak-status-badge ak-tone-${visual.tone} ${className}`.trim()}
      title={visual.description}
    >
      {visual.label}
    </span>
  );
}

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

export function Tabs({
  items,
  activeId,
  onChange,
}: {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const activeBtn = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (activeBtn && typeof activeBtn.scrollIntoView === "function") {
      activeBtn.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [activeId]);

  return (
    <div ref={listRef} className="ak-tabs-list" role="tablist" aria-label="Điều hướng phân mục">
      {items.map((item) => {
        const selected = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className="ak-tab-btn"
            onClick={() => onChange(item.id)}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge !== null && (
              <span className={`ak-tab-badge ${selected ? "is-active" : ""}`}>
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Dialog({
  open,
  title,
  description,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  useModalLifecycle(panelRef, open, onClose);

  if (!open) return null;

  return (
    <div
      className="ak-dialog-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="ak-dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
      >
        <div className="ak-dialog-header">
          <div style={{ minWidth: 0 }}>
            <h3 id={titleId} className="ak-dialog-title">
              {title}
            </h3>
            {description && (
              <p id={descId} className="ak-dialog-desc">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="ak-dialog-close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="ak-dialog-body">{children}</div>
        {footer && <div className="ak-dialog-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Xác nhận",
  cancelLabel = "Hủy bỏ",
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p style={{ margin: 0, fontSize: 14, color: "var(--washi-ink-secondary, #59413E)", lineHeight: 1.6 }}>
        {message}
      </p>
    </Dialog>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`ak-section-card ${className}`.trim()}>
      {(title || action) && (
        <div className="ak-section-card-header">
          <div>
            {title && <h2 className="ak-section-card-title">{title}</h2>}
            {subtitle && <p className="ak-section-card-subtitle">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="ak-empty-state">
      <div className="ak-empty-state-icon">{icon || <Inbox size={28} />}</div>
      <div className="ak-empty-state-title">{title}</div>
      {description && <p className="ak-empty-state-desc">{description}</p>}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Không thể tải dữ liệu",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="ak-error-state" role="alert">
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
        <AlertCircle size={20} style={{ color: "var(--washi-vermilion, #941D17)", marginTop: 2, flexShrink: 0 }} />
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--washi-vermilion, #941D17)" }}>{title}</div>
          <div style={{ fontSize: 13.5, color: "var(--washi-ink-secondary, #59413E)", marginTop: 4 }}>{message}</div>
        </div>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Thử lại
        </Button>
      )}
    </div>
  );
}

export function Skeleton({
  width = "100%",
  height = 18,
}: {
  width?: string | number;
  height?: string | number;
}) {
  return <div className="ak-skeleton" style={{ width, height }} />;
}

export function Breadcrumb({
  items,
}: {
  items: Array<{ label: string; to?: string }>;
}) {
  return (
    <nav className="ak-breadcrumb" aria-label="Điều hướng đường dẫn">
      {items.map((item, idx) => (
        <React.Fragment key={`${item.label}-${idx}`}>
          {idx > 0 && (
            <ChevronRight
              size={14}
              aria-hidden="true"
              style={{ color: "var(--washi-ink-muted, #8C716D)", flexShrink: 0 }}
            />
          )}
          {item.to ? (
            <Link to={item.to}>{item.label}</Link>
          ) : (
            <span className="ak-breadcrumb-current" aria-current="page">
              {item.label}
            </span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

export * from "./WashiPrimitives";

