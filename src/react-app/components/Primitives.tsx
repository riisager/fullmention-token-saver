import React, { useEffect, useId, useRef, useState } from "react";
import { TrendingDown, TrendingUp, X } from "lucide-react";

/**
 * FullMention 10-path custom SVG mark + signature `Fu[llM -> LLM]ention` morphing neon glow effect.
 */
export function BrandLogo({
  size = 20,
  showText = true,
  activePulse = false,
  badgeText,
}: {
  size?: number;
  showText?: boolean;
  activePulse?: boolean;
  badgeText?: string;
}) {
  const [hovered, setHovered] = useState(false);
  const [scrollActive, setScrollActive] = useState(false);

  useEffect(() => {
    setScrollActive(true);
    const introTimer = window.setTimeout(() => setScrollActive(false), 1500);

    let scrollTimer: number | undefined;
    const handleScroll = () => {
      setScrollActive(true);
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        setScrollActive(false);
      }, 1200);
    };

    window.addEventListener("scroll", handleScroll, { passive: true, capture: true });
    return () => {
      window.clearTimeout(introTimer);
      window.clearTimeout(scrollTimer);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, []);

  const isLlmMorphed = hovered || scrollActive || activePulse;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="inline-flex items-center gap-2.5 select-none cursor-pointer group"
      title="FullMention · Open-Source Grounded AI Token-Saver PoC"
    >
      <div
        className={`flex items-center justify-center rounded-xl shrink-0 transition-transform duration-300 group-hover:scale-105 ${
          isLlmMorphed ? "animate-logo-squircle" : ""
        }`}
        style={{
          width: size + 12,
          height: size + 12,
          background: "linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)",
          boxShadow: "0 4px 12px rgba(6, 182, 212, 0.25)",
        }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 400 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="text-white transition-transform duration-500"
        >
          <path
            d="M97.8357 54.6682C177.199 59.5311 213.038 52.9891 238.043 52.9891C261.298 52.9891 272.24 129.465 262.683 152.048C253.672 173.341 100.331 174.196 93.1919 165.763C84.9363 156.008 89.7095 115.275 89.7095 101.301"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M98.3318 190.694C-10.6597 291.485 121.25 273.498 148.233 295.083"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M98.3301 190.694C99.7917 213.702 101.164 265.697 100.263 272.899"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M208.308 136.239C208.308 131.959 208.308 127.678 208.308 123.399"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M177.299 137.271C177.035 133.883 177.3 126.121 177.3 123.399"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M203.398 241.72C352.097 239.921 374.881 226.73 312.524 341.859"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M285.55 345.448C196.81 341.85 136.851 374.229 178.223 264.509"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M180.018 345.448C160.77 331.385 139.302 320.213 120.658 304.679"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M218.395 190.156C219.024 205.562 219.594 220.898 219.594 236.329"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M218.395 190.156C225.896 202.037 232.97 209.77 241.777 230.329"
            stroke="currentColor"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {showText && (
        <div className="flex items-center gap-1.5">
          <span
            className="text-lg font-extrabold tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            <span style={{ color: "var(--text-primary)" }}>Fu</span>
            <span
              className={`transition-all duration-300 ${
                isLlmMorphed ? "animate-llm-glow" : ""
              }`}
              style={{
                color: isLlmMorphed ? "var(--accent-hover)" : "var(--text-primary)",
              }}
            >
              {isLlmMorphed ? "LL" : "ll"}
            </span>
            <span
              className={`transition-all duration-300 ${
                isLlmMorphed ? "animate-llm-glow" : ""
              }`}
              style={{
                color: isLlmMorphed ? "var(--accent-hover)" : "var(--accent)",
              }}
            >
              M
            </span>
            <span
              className="transition-all duration-300"
              style={{
                color: isLlmMorphed ? "var(--text-primary)" : "var(--accent)",
              }}
            >
              ention
            </span>
          </span>

          {badgeText && (
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              style={{
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent)",
              }}
            >
              {badgeText}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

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
      className={`rounded-2xl p-5 border transition-shadow ${className}`}
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: highlight ? "var(--accent)" : "var(--border-subtle)",
        boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
      }}
    >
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
    <SurfaceCard highlight={highlight} className="flex flex-col justify-between gap-2">
      <div className="flex min-h-[20px] items-center justify-between gap-2">
        <span
          className="truncate text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--text-muted)" }}
          title={label}
        >
          {label}
        </span>
        {icon && (
          <span className="shrink-0" style={{ color: "var(--accent)" }}>
            {icon}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-baseline gap-2 mt-1 min-w-0">
        <div
          className="text-2xl font-extrabold tracking-tight whitespace-nowrap"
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
  tone?: "accent" | "success" | "warning" | "danger" | "neutral";
  children: React.ReactNode;
}) {
  const styles: Record<string, React.CSSProperties> = {
    accent: { backgroundColor: "var(--accent-soft)", color: "var(--accent)" },
    success: { backgroundColor: "var(--success-soft)", color: "var(--success)" },
    warning: { backgroundColor: "var(--warning-soft)", color: "var(--warning)" },
    danger: { backgroundColor: "var(--danger-soft)", color: "var(--danger)" },
    neutral: { backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" },
  };

  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap"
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
            className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: active ? "var(--bg-surface)" : "transparent",
              color: active ? "var(--accent)" : "var(--text-secondary)",
              boxShadow: active ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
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
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold shrink-0"
      style={{ backgroundColor: "var(--success-soft)", color: "var(--success)" }}
    >
      <TrendingDown size={12} />
      {text}
    </span>
  );
}

export function PositiveDeltaPill({ text }: { text: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold shrink-0"
      style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
    >
      <TrendingUp size={12} />
      {text}
    </span>
  );
}
