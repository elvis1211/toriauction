import React from "react";
import { Loader2 } from "lucide-react";

export type WashiCardTone = "white" | "warm" | "tray";

export interface WashiCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: WashiCardTone;
  as?: "div" | "section" | "article" | "aside";
}

export function WashiCard({
  tone = "white",
  as = "div",
  className = "",
  children,
  ...rest
}: WashiCardProps) {
  const toneClass =
    tone === "warm"
      ? "washi-card-warm"
      : tone === "tray"
        ? "washi-card-tray"
        : "washi-card";

  const Component = as;
  return (
    <Component className={`${toneClass} ${className}`.trim()} {...rest}>
      {children}
    </Component>
  );
}

export type WashiButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

export type WashiButtonSize = "sm" | "md" | "lg";

export interface WashiButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: WashiButtonVariant;
  size?: WashiButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
}

export function WashiButton({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  children,
  className = "",
  disabled,
  type = "button",
  ...rest
}: WashiButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`washi-btn washi-btn-${variant} washi-btn-${size} ${className}`.trim()}
      {...rest}
    >
      {loading ? (
        <Loader2
          size={15}
          aria-hidden="true"
          style={{ animation: "spin 1s linear infinite" }}
        />
      ) : (
        icon
      )}
      <span>{children}</span>
    </button>
  );
}

export type WashiBadgeTone =
  | "neutral"
  | "info"
  | "success"
  | "warning"
  | "gold"
  | "danger"
  | "vermilion";

export interface WashiBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: WashiBadgeTone;
  icon?: React.ReactNode;
}

export function WashiBadge({
  tone = "neutral",
  icon,
  children,
  className = "",
  ...rest
}: WashiBadgeProps) {
  return (
    <span
      className={`washi-badge washi-badge-${tone} ${className}`.trim()}
      {...rest}
    >
      {icon}
      <span>{children}</span>
    </span>
  );
}

export interface WashiMicroLabelProps
  extends React.HTMLAttributes<HTMLSpanElement> {
  as?: "span" | "p" | "div" | "h4";
}

export function WashiMicroLabel({
  as = "span",
  className = "",
  children,
  ...rest
}: WashiMicroLabelProps) {
  const Component = as;
  return (
    <Component className={`washi-micro-label ${className}`.trim()} {...rest}>
      {children}
    </Component>
  );
}

export interface WashiFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export function WashiField({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
  className = "",
}: WashiFieldProps) {
  return (
    <div className={`washi-field ${className}`.trim()}>
      <label className="washi-label" htmlFor={htmlFor}>
        <span>{label}</span>
        {required ? (
          <span
            aria-hidden="true"
            style={{ color: "var(--washi-vermilion)", marginLeft: 4 }}
          >
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <span
          role="alert"
          style={{
            color: "var(--washi-vermilion)",
            fontSize: 12.5,
            fontWeight: 500,
          }}
        >
          {error}
        </span>
      ) : hint ? (
        <span className="washi-body-sm">{hint}</span>
      ) : null}
    </div>
  );
}
