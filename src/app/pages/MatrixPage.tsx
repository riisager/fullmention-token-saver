import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { BENCHMARK_PRESETS } from "../../benchmarks/index.ts";
import type { ChannelId, ProbeResultRow } from "../../core/index.ts";
import { SegmentedGroup, StatusBadge } from "../components/Primitives.tsx";
import { CHANNEL_UI, type DatasetId } from "../constants.ts";
import type { CustomRunCheckpoint } from "../lib/idbStore.ts";

const PAGE_SIZE = 50;

export function MatrixPage({
  activeDatasetId,
  onSelectDataset,
  customCheckpoint,
  rows,
  channelFilter,
  onChangeChannelFilter,
  onInspectRow,
}: {
  activeDatasetId: DatasetId;
  onSelectDataset: (id: DatasetId) => void;
  customCheckpoint: CustomRunCheckpoint | null;
  rows: ProbeResultRow[];
  channelFilter: ChannelId | "all";
  onChangeChannelFilter: (ch: ChannelId | "all") => void;
  onInspectRow: (row: ProbeResultRow) => void;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  useEffect(() => {
    setPage(0);
  }, [activeDatasetId, channelFilter, search]);

  const datasetOptions: Array<{ value: DatasetId; label: string }> = BENCHMARK_PRESETS.map((p) => ({
    value: p.id,
    label: `${p.brandName} (100)`,
  }));
  if (customCheckpoint) {
    datasetOptions.push({
      value: "custom_live",
      label: `Custom · ${customCheckpoint.brandName}`,
    });
  }

  const searchedRows = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter(
      (r) =>
        r.keyword.toLowerCase().includes(q) ||
        r.cluster.toLowerCase().includes(q) ||
        r.entities.some((e) => e.name.toLowerCase().includes(q) || e.domain.toLowerCase().includes(q))
    );
  }, [rows, search]);

  const totalPages = Math.max(1, Math.ceil(searchedRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleRows = searchedRows.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div
        className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between pb-4 border-b"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div className="max-w-xl">
          <div
            className="text-[11px] font-bold uppercase tracking-widest mb-1"
            style={{ color: "var(--accent)" }}
          >
            Probe Inspector · {searchedRows.length.toLocaleString("en-US")} Grounded Calls
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight m-0">
            Codebook Matrix
          </h1>
          <p className="text-xs m-0 mt-1" style={{ color: "var(--text-muted)" }}>
            Click any row to inspect the raw 6-line LLM payload, all 4 buyer podiums, 0-token
            citations, and Stage-2 Full-Chat Deep Dive.
          </p>
        </div>

        <div className="shrink-0">
          <SegmentedGroup
            value={activeDatasetId}
            onChange={onSelectDataset}
            options={datasetOptions}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedGroup
          value={channelFilter}
          onChange={onChangeChannelFilter}
          options={[
            { value: "all", label: "All Surfaces" },
            { value: "chatgpt_app", label: "ChatGPT" },
            { value: "gemini_app", label: "Gemini App" },
            { value: "ai_overviews", label: "AI Overviews" },
          ]}
        />

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter keywords or brands..."
              className="rounded-xl border pl-8 pr-3 py-1.5 text-xs outline-none w-60"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="p-1.5 rounded-lg border cursor-pointer disabled:opacity-40"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
                aria-label="Previous page"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="font-mono text-[11px] px-1" style={{ color: "var(--text-muted)" }}>
                {safePage + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="p-1.5 rounded-lg border cursor-pointer disabled:opacity-40"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
                aria-label="Next page"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="data-table-region">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: "30%" }}>Keyword &amp; Cluster</th>
              <th style={{ width: "15%" }}>Surface</th>
              <th style={{ width: "35%" }}>Top Ranked Entities (A1..A4)</th>
              <th style={{ width: "10%", textAlign: "right" }}>Target SoV</th>
              <th style={{ width: "10%", textAlign: "right" }}>Tokens</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => {
              const cMeta = CHANNEL_UI[row.channel];
              const topEntities = row.entities.slice(0, 4);
              return (
                <tr key={row.id} onClick={() => onInspectRow(row)} className="cursor-pointer">
                  <td>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-xs" style={{ color: "var(--text-primary)" }}>
                        {row.keyword}
                      </span>
                      {row.fullChats && row.fullChats.length > 0 && (
                        <StatusBadge tone="success">
                          {row.fullChats.length} Chat{row.fullChats.length > 1 ? "s" : ""}
                        </StatusBadge>
                      )}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {row.cluster}
                    </div>
                  </td>
                  <td>
                    <span className="text-xs font-medium whitespace-nowrap" style={{ color: "var(--text-secondary)" }}>
                      {cMeta.label}
                    </span>
                  </td>
                  <td>
                    {row.status === "failed" ? (
                      <span className="text-xs" style={{ color: "var(--danger)" }}>
                        {row.errorMsg}
                      </span>
                    ) : topEntities.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {topEntities.map((ent, idx) => (
                          <span
                            key={ent.canonicalKey}
                            className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px]"
                            style={{
                              backgroundColor: ent.isTarget ? "var(--accent-soft)" : "var(--bg-elevated)",
                              borderColor: ent.isTarget ? "var(--accent)" : "var(--border-subtle)",
                              color: ent.isTarget ? "var(--accent)" : "var(--text-secondary)",
                              fontWeight: ent.isTarget ? 700 : 500,
                            }}
                          >
                            <span className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                              {idx + 1}.
                            </span>
                            {ent.name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                        Inspect raw probe payload
                      </span>
                    )}
                  </td>
                  <td
                    className="font-mono text-xs font-bold whitespace-nowrap"
                    style={{
                      textAlign: "right",
                      color: row.targetCommercialSov > 0 ? "var(--accent)" : "var(--text-muted)",
                    }}
                  >
                    {row.targetCommercialSov.toFixed(1)}%
                  </td>
                  <td
                    className="font-mono text-xs whitespace-nowrap"
                    style={{ textAlign: "right", color: "var(--text-muted)" }}
                  >
                    {row.outputTokens} tok
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
