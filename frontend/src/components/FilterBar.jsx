import React from "react";
import { LOTTERY_SCHEMES, PRIZE_CATEGORIES } from "../api/client";

export default function FilterBar({
  filters,
  onChange,
  showPrize = true,
  showSearch = false,
  onApply,
  children,
}) {
  const update = (key, val) => onChange({ ...filters, [key]: val });

  return (
    <div className="terminal-card p-4 flex flex-wrap items-end gap-3">
      <div className="flex flex-col gap-1 min-w-[160px]">
        <label className="text-[11px] uppercase tracking-wider text-slate-400">
          Lottery Scheme
        </label>
        <select
          className="terminal-input"
          value={filters.lottery_name || "all"}
          onChange={(e) => update("lottery_name", e.target.value)}
        >
          <option value="all">All Schemes</option>
          {LOTTERY_SCHEMES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {showPrize && (
        <div className="flex flex-col gap-1 min-w-[140px]">
          <label className="text-[11px] uppercase tracking-wider text-slate-400">
            Prize Category
          </label>
          <select
            className="terminal-input capitalize"
            value={filters.prize_category || "all"}
            onChange={(e) => update("prize_category", e.target.value)}
          >
            <option value="all">All Prizes</option>
            {PRIZE_CATEGORIES.map((p) => (
              <option key={p} value={p} className="capitalize">
                {p}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label className="text-[11px] uppercase tracking-wider text-slate-400">
          Start Date
        </label>
        <input
          type="date"
          className="terminal-input"
          value={filters.start_date || ""}
          onChange={(e) => update("start_date", e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[11px] uppercase tracking-wider text-slate-400">
          End Date
        </label>
        <input
          type="date"
          className="terminal-input"
          value={filters.end_date || ""}
          onChange={(e) => update("end_date", e.target.value)}
        />
      </div>

      {showSearch && (
        <div className="flex flex-col gap-1 flex-1 min-w-[180px]">
          <label className="text-[11px] uppercase tracking-wider text-slate-400">
            Winning Number / Draw
          </label>
          <input
            type="text"
            placeholder="e.g. 0042 or SS-412"
            className="terminal-input font-mono"
            value={filters.search || ""}
            onChange={(e) => update("search", e.target.value)}
          />
        </div>
      )}

      {onApply && (
        <button onClick={onApply} className="terminal-btn-primary">
          Apply Filters
        </button>
      )}
      {children}
    </div>
  );
}
