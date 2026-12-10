import React, { useEffect, useId, useRef } from "react";
import { TrendingDown, TrendingUp, X } from "lucide-react";
import type { BadgeTone } from "../constants.ts";

export function SurfaceCard({
  children,
  className = "",
  highlight = false,
}: {
  children: React.ReactNode;
  className?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-5 border relative overflow-hidden ${className}`}
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: highlight ? "var(--border-strong)" : "var(--border-subtle)",
      }}
    >
      {highlight && (
        <div
          className="absolute inset-x-0 top-0 h-[2px]"
          style={{
            background: "linear-gradient(90deg, transparent, var(--accent), transparent)",
          }}
        />
      )}
      {children}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  subtitle,
  badge,
  highlight = false,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  highlight?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <SurfaceCard highlight={highlight} className="flex flex-col justify-between gap-1.5 p-4">
      <div className="flex min-h-[18px] items-center justify-between gap-2">
        <span
          className="truncate text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: "var(--text-muted)" }}
          title={label}
        >
          {label}
        </span>
        {icon && (
          <span className="shrink-0" style={{ color: "var(--text-muted)" }}>
            {icon}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-baseline gap-2 mt-0.5 min-w-0">
        <div
          className="text-2xl font-extrabold tracking-tight font-mono whitespace-nowrap"
          style={{ color: highlight ? "var(--accent)" : "var(--text-primary)" }}
        >
          {value}
        </div>
        {badge}
      </div>
      {subtitle && (
        <div className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
          {subtitle}
        </div>
      )}
    </SurfaceCard>
  );
}

export function StatusBadge({
  tone = "neutral",
  children,
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
}) {
  const styles: Record<BadgeTone, React.CSSProperties> = {
    accent: { backgroundColor: "var(--accent-soft)", color: "var(--accent)" },
    success: { backgroundColor: "var(--success-soft)", color: "var(--success)" },
    warning: { backgroundColor: "var(--warning-soft)", color: "var(--warning)" },
    danger: { backgroundColor: "var(--danger-soft)", color: "var(--danger)" },
    neutral: { backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" },
  };

  return (
    <span
      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md whitespace-nowrap"
      style={styles[tone]}
    >
      {children}
    </span>
  );
}

export function SegmentedGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div
      className="inline-flex flex-wrap items-center p-1 rounded-xl border gap-0.5"
      style={{
        backgroundColor: "var(--bg-elevated)",
        borderColor: "var(--border-subtle)",
      }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: active ? "var(--bg-surface)" : "transparent",
              color: active ? "var(--text-primary)" : "var(--text-muted)",
              boxShadow: active ? "0 1px 2px rgba(0,0,0,0.18)" : "none",
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function SlideOverDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="slide-over-dialog"
      aria-labelledby={titleId}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          dialogRef.current?.close();
        }
      }}
    >
      <div
        className="flex items-start justify-between gap-4 px-6 py-5 border-b shrink-0"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div className="min-w-0">
          <h2
            id={titleId}
            className="text-lg font-bold truncate m-0"
            style={{ color: "var(--text-primary)" }}
          >
            {title}
          </h2>
          {subtitle && (
            <div className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
              {subtitle}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close drawer"
          className="p-2 rounded-lg transition-colors cursor-pointer shrink-0"
          style={{
            backgroundColor: "var(--bg-elevated)",
            color: "var(--text-secondary)",
          }}
        >
          <X size={18} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-6">{children}</div>
    </dialog>
  );
}

export function SavingsPill({ text }: { text: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold shrink-0"
      style={{ backgroundColor: "var(--success-soft)", color: "var(--success)" }}
    >
      <TrendingDown size={11} />
      {text}
    </span>
  );
}

export function PositiveDeltaPill({ text }: { text: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold shrink-0"
      style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
    >
      <TrendingUp size={11} />
      {text}
    </span>
  );
}
