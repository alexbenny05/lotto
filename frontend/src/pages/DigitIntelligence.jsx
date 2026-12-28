import React, { useEffect, useState } from "react";
import { getFullStatistics } from "../api/client";
import FilterBar from "../components/FilterBar";
import PlotlyChart from "../components/PlotlyChart";

export default function DigitIntelligence() {
  const [filters, setFilters] = useState({
    lottery_name: "all",
    prize_category: "all",
    start_date: "",
    end_date: "",
  });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = () => {
    setLoading(true);
    getFullStatistics(filters)
      .then(setStats)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <FilterBar filters={filters} onChange={setFilters} onApply={load} />

      {loading ? (
        <div className="terminal-card p-8 text-center text-slate-400">
          Building positional digit heatmaps...
        </div>
      ) : !stats || stats.empty ? (
        <div className="terminal-card p-8 text-center text-slate-500">
          No records available for heatmap generation.
        </div>
      ) : (
        <>
          {/* Overall + Positional Combined Matrix Heatmap */}
          <div className="terminal-card p-5">
            <h2 className="text-base font-semibold text-white mb-1">
              Positional Digit Frequency Heatmap (Thousands → Units)
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Rows represent digit positions; columns represent digits 0 through 9.
            </p>
            <PlotlyChart
              className="w-full h-80"
              data={[
                {
                  z: [stats.heatmap.overall, ...stats.heatmap.matrix],
                  x: stats.heatmap.digits,
                  y: ["Overall (All Pos)", ...stats.heatmap.positions],
                  type: "heatmap",
                  colorscale: [
                    [0, "#070B14"],
                    [0.35, "#064E3B"],
                    [0.7, "#10B981"],
                    [1, "#6EE7B7"],
                  ],
                  texttemplate: "%{z}",
                  hoverongaps: false,
                },
              ]}
              layout={{ margin: { t: 20, r: 20, b: 40, l: 120 } }}
            />
          </div>

          {/* Individual Position Heatmaps / Bar Profiles */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {["thousands", "hundreds", "tens", "units"].map((pos, idx) => {
              const row = stats.positional_frequency[pos] || [];
              return (
                <div key={pos} className="terminal-card p-4">
                  <h3 className="text-sm font-semibold text-white capitalize mb-2">
                    {pos} Position Frequency
                  </h3>
                  <PlotlyChart
                    className="w-full h-60"
                    data={[
                      {
                        z: [row.map((r) => r.count)],
                        x: row.map((r) => r.digit),
                        y: [pos.toUpperCase()],
                        type: "heatmap",
                        colorscale: "Viridis",
                        texttemplate: "%{z}",
                        showscale: false,
                      },
                    ]}
                    layout={{ margin: { t: 16, r: 16, b: 36, l: 90 } }}
                  />
                  <div className="mt-2 grid grid-cols-5 gap-1.5 text-[11px] font-mono">
                    {row.map((r) => (
                      <div
                        key={r.digit}
                        className="px-2 py-1 rounded bg-[#070B14] border border-slate-800 flex justify-between"
                      >
                        <span className="text-slate-400">{r.digit}:</span>
                        <span className="text-emerald-400">{r.percentage}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
