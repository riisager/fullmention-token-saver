import { useState } from "react";
import {
  Check,
  ChevronDown,
  Code2,
  Cpu,
  ExternalLink,
  FlaskConical,
  KeyRound,
  LayoutDashboard,
  Menu,
  Moon,
  Sparkles,
  Sun,
  X,
  Zap,
} from "lucide-react";
import { BENCHMARK_PRESETS } from "../../benchmarks/index.ts";
import type { DatasetId, TabId } from "../constants.ts";
import type { ColorTheme } from "../hooks/useTheme.ts";
import type { CustomRunCheckpoint } from "../lib/idbStore.ts";
import { BrandLogo } from "./BrandLogo.tsx";
import { StatusBadge } from "./Primitives.tsx";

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
  activeDatasetId,
  onSelectDataset,
  activeBrandMeta,
  uniqueKeywords,
  evaluatedBuyerPrompts,
  filteredRowCount,
  customCheckpoint,
  isRunningLive,
  hasRamKey,
}: {
  theme: ColorTheme;
  onToggleTheme: () => void;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  activeDatasetId: DatasetId;
  onSelectDataset: (id: DatasetId) => void;
  activeBrandMeta: ActiveBrandMeta;
  uniqueKeywords: number;
  evaluatedBuyerPrompts: number;
  filteredRowCount: number;
  customCheckpoint: CustomRunCheckpoint | null;
  isRunningLive: boolean;
  hasRamKey: boolean;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [datasetPickerOpen, setDatasetPickerOpen] = useState(false);

  const navItems: Array<{
    id: TabId;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: string;
  }> = [
    { id: "explainer", label: "Start Here · Visual Guide", icon: Sparkles },
    { id: "overview", label: "Token Benchmark & SoV", icon: LayoutDashboard },
    { id: "ground_truth", label: "Real Chats Proof", icon: FlaskConical, badge: "360" },
    {
      id: "matrix",
      label: "Raw Codebook Matrix",
      icon: Code2,
      badge: String(filteredRowCount),
    },
    { id: "runner", label: "Live 1,000-Kw BYOK", icon: Zap },
    { id: "architecture", label: "System Prompt & CLI", icon: Cpu },
  ];

  return (
    <>
      {/* Mobile Header */}
      <header
        className="lg:hidden flex items-center justify-between px-4 py-3 border-b sticky top-0 z-30"
        style={{ backgroundColor: "var(--bg-sidebar)", borderColor: "var(--border-subtle)" }}
      >
        <BrandLogo size={19} activePulse={isRunningLive} badgeText="OSS" />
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
        } lg:flex flex-col w-full lg:w-72 shrink-0 border-r lg:sticky lg:top-0 lg:h-screen z-30`}
        style={{ backgroundColor: "var(--bg-sidebar)", borderColor: "var(--border-subtle)" }}
      >
        <div className="px-4 pt-4 pb-2.5 hidden lg:flex items-center justify-between gap-2">
          <BrandLogo size={19} activePulse={isRunningLive} badgeText="OSS" />
          <button
            type="button"
            onClick={onToggleTheme}
            className="p-1.5 rounded-lg border cursor-pointer shrink-0"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-secondary)",
            }}
            title="Toggle Dark / Light Mode"
          >
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>

        {/* Benchmark Dataset / Preset Switcher Popover */}
        <div className="px-4 py-2.5 relative">
          <div
            className="text-[10px] font-bold uppercase tracking-wider mb-1.5 px-1"
            style={{ color: "var(--text-muted)" }}
          >
            Active Benchmark Group
          </div>
          <button
            type="button"
            onClick={() => setDatasetPickerOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="min-w-0">
              <div
                className="text-xs font-extrabold truncate"
                style={{ color: "var(--text-primary)" }}
              >
                {activeBrandMeta.label}
              </div>
              <div className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                {activeBrandMeta.targetDomain} · {uniqueKeywords} kws ·{" "}
                {evaluatedBuyerPrompts.toLocaleString("en-US")} prompts
              </div>
            </div>
            <ChevronDown size={15} className="shrink-0" style={{ color: "var(--text-muted)" }} />
          </button>

          {datasetPickerOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setDatasetPickerOpen(false)} />
              <div
                className="absolute left-4 right-4 top-full mt-1 z-50 rounded-2xl border p-2 shadow-2xl"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-strong)",
                }}
              >
                <div
                  className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  3 × 100-Keyword Live API Benchmarks
                </div>
                <div className="flex flex-col gap-0.5">
                  {BENCHMARK_PRESETS.map((p) => {
                    const selected = activeDatasetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onSelectDataset(p.id);
                          setDatasetPickerOpen(false);
                        }}
                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left cursor-pointer"
                        style={{
                          backgroundColor: selected ? "var(--accent-soft)" : "transparent",
                        }}
                      >
                        <div className="min-w-0">
                          <div
                            className="text-xs font-bold truncate"
                            style={{ color: selected ? "var(--accent)" : "var(--text-primary)" }}
                          >
                            {p.shortLabel}
                          </div>
                          <div
                            className="text-[11px] truncate"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {p.targetDomain} · 300 probes · 1,200 prompts
                          </div>
                        </div>
                        {selected && <Check size={14} style={{ color: "var(--accent)" }} />}
                      </button>
                    );
                  })}
                </div>

                {customCheckpoint && (
                  <div
                    className="border-t mt-1.5 pt-1.5"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectDataset("custom_live");
                        setDatasetPickerOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left cursor-pointer"
                      style={{
                        backgroundColor:
                          activeDatasetId === "custom_live" ? "var(--accent-soft)" : "transparent",
                      }}
                    >
                      <div className="min-w-0">
                        <div
                          className="text-xs font-bold truncate"
                          style={{ color: "var(--success)" }}
                        >
                          Custom BYOK · {customCheckpoint.brandName}
                        </div>
                        <div
                          className="text-[11px] truncate"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {customCheckpoint.targetDomain} · {customCheckpoint.keywords.length} kws
                        </div>
                      </div>
                      {activeDatasetId === "custom_live" && (
                        <Check size={14} style={{ color: "var(--success)" }} />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-2 flex flex-col gap-1 overflow-y-auto">
          {navItems.map((item) => {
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
                className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer text-left"
                style={{
                  backgroundColor: isActive ? "var(--accent-soft)" : "transparent",
                  color: isActive ? "var(--accent)" : "var(--text-secondary)",
                }}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon size={17} className="shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className="rounded-full px-2 py-0.5 font-mono text-[11px] font-bold shrink-0"
                    style={{
                      backgroundColor: isActive ? "var(--bg-surface)" : "var(--bg-elevated)",
                      color: isActive ? "var(--accent)" : "var(--text-muted)",
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zero-Storage BYOK Trust Card & MIT Footer */}
        <div
          className="p-4 border-t flex flex-col gap-3"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div
            onClick={() => onSelectTab("runner")}
            className="rounded-xl p-3 border cursor-pointer transition-colors"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center justify-between gap-2 text-xs mb-1">
              <span
                className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap"
                style={{ color: "var(--text-secondary)" }}
              >
                <KeyRound size={13} className="shrink-0" style={{ color: "var(--accent)" }} />
                BYOK RAM Mode
              </span>
              <StatusBadge tone={hasRamKey ? "success" : "neutral"}>
                {hasRamKey ? "Key in RAM" : "Demo Mode"}
              </StatusBadge>
            </div>
            <div className="text-[11px] leading-snug" style={{ color: "var(--text-muted)" }}>
              0 server DBs · Keys stay in browser RAM. Run 1 to 1,000+ keywords live.
            </div>
          </div>

          <div className="flex flex-col gap-1 px-1 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold" style={{ color: "var(--text-muted)" }}>
                MIT Open-Source PoC
              </span>
              <a
                href="https://fullmention.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-bold no-underline hover:underline"
                style={{ color: "var(--accent)" }}
              >
                fullmention.com <ExternalLink size={11} />
              </a>
            </div>
            <div
              className="flex items-center justify-between gap-2"
              style={{ color: "var(--text-muted)" }}
            >
              <a
                href="https://www.linkedin.com/in/riisager"
                target="_blank"
                rel="noreferrer"
                className="no-underline hover:underline"
                style={{ color: "var(--text-muted)" }}
              >
                By Søren Riisager (LinkedIn)
              </a>
              <a
                href="https://tulabot.com"
                target="_blank"
                rel="noreferrer"
                className="font-semibold no-underline hover:underline"
                style={{ color: "var(--text-secondary)" }}
              >
                tulabot.com
              </a>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
