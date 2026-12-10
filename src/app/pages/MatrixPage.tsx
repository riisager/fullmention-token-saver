import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { ChannelId, ProbeResultRow } from "../../core/index.ts";
import { SegmentedGroup, StatusBadge } from "../components/Primitives.tsx";
import { CHANNEL_UI } from "../constants.ts";

export function MatrixPage({
  rows,
  channelFilter,
  onChangeChannelFilter,
  onInspectRow,
}: {
  rows: ProbeResultRow[];
  channelFilter: ChannelId | "all";
  onChangeChannelFilter: (ch: ChannelId | "all") => void;
  onInspectRow: (row: ProbeResultRow) => void;
}) {
  const [search, setSearch] = useState("");

  const searchedRows = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter(
      (r) =>
        r.keyword.toLowerCase().includes(q) ||
        r.cluster.toLowerCase().includes(q) ||
        r.rawText.toLowerCase().includes(q)
    );
  }, [rows, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold m-0">
            Raw 6-Line ID-Codebook Matrix ({searchedRows.length} Probes)
          </h2>
          <p className="text-xs m-0 mt-1" style={{ color: "var(--text-muted)" }}>
            Click any row to inspect the exact compressed 6-line LLM payload (~155 output tokens)
            vs. its 4 decoded buyer prompts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
              placeholder="Filter keywords or entities..."
              className="rounded-xl border pl-8 pr-3 py-1.5 text-xs outline-none w-56"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
          </div>
          <SegmentedGroup
            value={channelFilter}
            onChange={onChangeChannelFilter}
            options={[
              { value: "all", label: "All" },
              { value: "chatgpt_app", label: "ChatGPT" },
              { value: "gemini_app", label: "Gemini" },
              { value: "ai_overviews", label: "AI Overviews" },
            ]}
          />
        </div>
      </div>

      <div className="data-table-region max-h-[72vh]">
        <table className="data-table">
          <thead>
            <tr>
              <th>Keyword &amp; Cluster</th>
              <th>AI Surface</th>
              <th>Raw 6-Line Codebook Output (Preview)</th>
              <th style={{ textAlign: "right" }}>Target SoV</th>
              <th style={{ textAlign: "right" }}>Out Tok / Cost</th>
            </tr>
          </thead>
          <tbody>
            {searchedRows.slice(0, 300).map((row) => {
              const cMeta = CHANNEL_UI[row.channel];
              const compactLine = row.rawText.split("\n").slice(1, 3).join("  ·  ");
              return (
                <tr
                  key={row.id}
                  onClick={() => onInspectRow(row)}
                  className="cursor-pointer"
                >
                  <td>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs" style={{ color: "var(--text-primary)" }}>
                        {row.keyword}
                      </span>
                      {row.fullChats && row.fullChats.length > 0 && (
                        <StatusBadge tone="success">
                          {row.fullChats.length} Full Chat{row.fullChats.length > 1 ? "s" : ""}
                        </StatusBadge>
                      )}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {row.cluster}
                    </div>
                  </td>
                  <td>
                    <StatusBadge tone={cMeta.tone}>{cMeta.label}</StatusBadge>
                  </td>
                  <td>
                    {row.status === "failed" ? (
                      <span className="text-xs" style={{ color: "var(--danger)" }}>
                        {row.errorMsg}
                      </span>
                    ) : (
                      <div
                        className="font-mono text-[11px] truncate max-w-[420px]"
                        style={{ color: "var(--accent)" }}
                      >
                        {compactLine}
                      </div>
                    )}
                  </td>
                  <td
                    className="font-mono text-xs font-bold whitespace-nowrap"
                    style={{ textAlign: "right", color: "var(--accent)" }}
                  >
                    {row.targetCommercialSov.toFixed(1)}%
                  </td>
                  <td
                    className="font-mono text-xs whitespace-nowrap"
                    style={{ textAlign: "right", color: "var(--text-muted)" }}
                  >
                    {row.outputTokens} tok · ${row.costUsd.toFixed(4)}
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
