import { useState } from "react";
import {
  Code2,
  Cpu,
  FlaskConical,
  LayoutDashboard,
  Menu,
  Moon,
  Sparkles,
  Sun,
  X,
  Zap,
} from "lucide-react";
import type { TabId } from "../constants.ts";
import type { ColorTheme } from "../hooks/useTheme.ts";
import { BrandLogo } from "./BrandLogo.tsx";

export interface ActiveBrandMeta {
  label: string;
  brandName: string;
  targetDomain: string;
  country: string;
  description: string;
  isCustom: boolean;
}

export function Sidebar({
  theme,
  onToggleTheme,
  activeTab,
  onSelectTab,
  filteredRowCount,
  isRunningLive,
  hasRamKey,
}: {
  theme: ColorTheme;
  onToggleTheme: () => void;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  filteredRowCount: number;
  isRunningLive: boolean;
  hasRamKey: boolean;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const learnGroup: Array<{
    id: TabId;
    label: string;
    icon: typeof LayoutDashboard;
    meta?: string;
  }> = [
    { id: "explainer", label: "How It Works", icon: Sparkles },
    { id: "ground_truth", label: "360-Chat Study", icon: FlaskConical, meta: "360" },
    { id: "architecture", label: "Prompt & CLI", icon: Cpu },
  ];

  const workspaceGroup: Array<{
    id: TabId;
    label: string;
    icon: typeof LayoutDashboard;
    meta?: string;
  }> = [
    { id: "overview", label: "Benchmarks & SoV", icon: LayoutDashboard },
    {
      id: "matrix",
      label: "Codebook Matrix",
      icon: Code2,
      meta: String(filteredRowCount || 300),
    },
    { id: "runner", label: "Live BYOK Runner", icon: Zap },
  ];

  const renderItem = (item: {
    id: TabId;
    label: string;
    icon: typeof LayoutDashboard;
    meta?: string;
  }) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onSelectTab(item.id);
          setMobileMenuOpen(false);
        }}
        className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer text-left w-full"
        style={{
          backgroundColor: isActive ? "var(--bg-elevated)" : "transparent",
          color: isActive ? "var(--text-primary)" : "var(--text-muted)",
        }}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon
            size={15}
            className="shrink-0"
            style={{ color: isActive ? "var(--accent)" : "var(--text-muted)" }}
          />
          <span className="truncate">{item.label}</span>
        </span>
        {item.meta && (
          <span
            className="font-mono text-[11px] shrink-0"
            style={{ color: isActive ? "var(--accent)" : "var(--text-muted)" }}
          >
            {item.meta}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {/* Mobile Header */}
      <header
        className="lg:hidden flex items-center justify-between px-4 py-3 border-b sticky top-0 z-30"
        style={{ backgroundColor: "var(--bg-sidebar)", borderColor: "var(--border-subtle)" }}
      >
        <BrandLogo size={18} activePulse={isRunningLive} badgeText="MIT" />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            className="p-1.5 rounded-lg cursor-pointer"
            style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}
            aria-label="Toggle color theme"
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="p-2 rounded-lg cursor-pointer"
            style={{ backgroundColor: "var(--bg-elevated)" }}
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {/* Left Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? "flex" : "hidden"
        } lg:flex flex-col w-full lg:w-60 shrink-0 border-r lg:sticky lg:top-0 lg:h-screen z-30`}
        style={{ backgroundColor: "var(--bg-sidebar)", borderColor: "var(--border-subtle)" }}
      >
        <div
          className="px-4 py-4 hidden lg:flex items-center justify-between gap-2 border-b"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <BrandLogo size={18} activePulse={isRunningLive} badgeText="MIT" />
          <button
            type="button"
            onClick={onToggleTheme}
            className="p-1.5 rounded-lg border cursor-pointer shrink-0 transition-colors"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-muted)",
            }}
            title="Toggle Dark / Light Mode"
          >
            {theme === "dark" ? <Sun size={13} /> : <Moon size={13} />}
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 flex flex-col gap-5 overflow-y-auto">
          <div>
            <div
              className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: "var(--text-muted)" }}
            >
              Concept &amp; Proof
            </div>
            <div className="flex flex-col gap-0.5">{learnGroup.map(renderItem)}</div>
          </div>

          <div>
            <div
              className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: "var(--text-muted)" }}
            >
              Data &amp; Runner
            </div>
            <div className="flex flex-col gap-0.5">{workspaceGroup.map(renderItem)}</div>
          </div>
        </nav>

        {/* Clean, calm footer */}
        <div
          className="p-3.5 border-t space-y-3"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <button
            type="button"
            onClick={() => {
              onSelectTab("runner");
              setMobileMenuOpen(false);
            }}
            className="w-full rounded-lg px-3 py-2 border text-left cursor-pointer transition-colors"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="flex items-center gap-1.5" style={{ color: "var(--text-primary)" }}>
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: hasRamKey ? "var(--success)" : "var(--accent)",
                  }}
                />
                {hasRamKey ? "BYOK Key Active" : "Zero-Storage BYOK"}
              </span>
              <span className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                RAM only
              </span>
            </div>
          </button>

          <div
            className="px-1 flex flex-wrap items-center justify-between gap-y-1 text-[11px]"
            style={{ color: "var(--text-muted)" }}
          >
            <a
              href="https://www.fullmention.com"
              target="_blank"
              rel="noreferrer"
              className="hover:underline no-underline font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              Guides &amp; 16 Skills
            </a>
            <span>·</span>
            <a
              href="https://github.com/riisager/fullmention-token-saver"
              target="_blank"
              rel="noreferrer"
              className="hover:underline no-underline"
              style={{ color: "var(--text-muted)" }}
            >
              GitHub
            </a>
            <span>·</span>
            <a
              href="https://tulabot.com"
              target="_blank"
              rel="noreferrer"
              className="hover:underline no-underline"
              style={{ color: "var(--text-muted)" }}
            >
              tulabot.com
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}
