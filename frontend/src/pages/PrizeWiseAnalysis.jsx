import React, { useEffect, useState } from "react";
import { getPrizeWiseAnalysis, PRIZE_CATEGORIES } from "../api/client";
import FilterBar from "../components/FilterBar";
import PlotlyChart from "../components/PlotlyChart";

export default function PrizeWiseAnalysis() {
  const [filters, setFilters] = useState({
    lottery_name: "all",
    start_date: "",
    end_date: "",
  });
  const [selectedPrize, setSelectedPrize] = useState("first");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = () => {
    setLoading(true);
    getPrizeWiseAnalysis(filters)
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const current = data?.prizes?.[selectedPrize];

  return (
    <div className="space-y-6">
      <FilterBar filters={filters} onChange={setFilters} showPrize={false} onApply={load} />

      {/* Prize Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {PRIZE_CATEGORIES.map((p) => (
          <button
            key={p}
            onClick={() => setSelectedPrize(p)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold capitalize transition-all ${
              selectedPrize === p
                ? "bg-emerald-500 text-slate-950"
                : "bg-[#0F1623] text-slate-300 border border-slate-800 hover:border-slate-600"
            }`}
          >
            {p} Prize {data?.prizes?.[p] ? `(${data.prizes[p].count})` : ""}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="terminal-card p-8 text-center text-slate-400">
          Analyzing prize tiers...
        </div>
      ) : !current ? (
        <div className="terminal-card p-8 text-center text-slate-500">
          No records found for <span className="capitalize">{selectedPrize}</span> prize.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="terminal-card p-4">
              <h3 className="text-sm font-semibold text-white capitalize mb-2">
                {selectedPrize} Prize — Digit Frequency (0–9)
              </h3>
              <PlotlyChart
                data={[
                  {
                    x: current.digit_frequency.map((d) => d.digit),
                    y: current.digit_frequency.map((d) => d.percentage),
                    type: "bar",
                    marker: { color: "#10B981" },
                  },
                ]}
              />
            </div>

            <div className="terminal-card p-4">
              <h3 className="text-sm font-semibold text-white capitalize mb-2">
                {selectedPrize} Prize — Positional Heatmap
              </h3>
              <PlotlyChart
                data={[
                  {
                    z: current.positional_matrix,
                    x: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"],
                    y: ["Thousands", "Hundreds", "Tens", "Units"],
                    type: "heatmap",
                    colorscale: "YlGnBu",
                    texttemplate: "%{z}",
                  },
                ]}
                layout={{ margin: { t: 20, r: 20, b: 36, l: 90 } }}
              />
            </div>

            <div className="terminal-card p-4">
              <h3 className="text-sm font-semibold text-white capitalize mb-2">
                Top 2-Digit Endings
              </h3>
              <PlotlyChart
                data={[
                  {
                    x: current.two_digit_endings.map((e) => e.ending),
                    y: current.two_digit_endings.map((e) => e.count),
                    type: "bar",
                    marker: { color: "#38BDF8" },
                  },
                ]}
              />
            </div>

            <div className="terminal-card p-4">
              <h3 className="text-sm font-semibold text-white capitalize mb-2">
                Monthly Distribution
              </h3>
              <PlotlyChart
                data={[
                  {
                    x: current.monthly_distribution.map((m) => m.month),
                    y: current.monthly_distribution.map((m) => m.count),
                    type: "scatter",
                    mode: "lines+markers",
                    line: { color: "#F59E0B" },
                  },
                ]}
              />
            </div>
          </div>

          {/* First vs Lower Prize Comparison */}
          {data?.first_vs_lower && (
            <div className="terminal-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-white">
                  First Prize vs Lower Prizes (4th–7th) Comparison
                </h3>
                <div className="flex gap-4 text-xs font-mono">
                  <span className="text-emerald-400">
                    Cosine Similarity: {data.first_vs_lower.digit_cosine_similarity}
                  </span>
                  <span className="text-sky-400">
                    2D Ending Jaccard: {data.first_vs_lower.two_digit_ending_jaccard}
                  </span>
                </div>
              </div>
              <PlotlyChart
                data={[
                  {
                    name: `First Prize (n=${data.first_vs_lower.first_count})`,
                    x: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"],
                    y: data.first_vs_lower.first_digit_pct,
                    type: "bar",
                    marker: { color: "#10B981" },
                  },
                  {
                    name: `Lower Prizes (n=${data.first_vs_lower.lower_count})`,
                    x: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"],
                    y: data.first_vs_lower.lower_digit_pct,
                    type: "bar",
                    marker: { color: "#38BDF8" },
                  },
                ]}
                layout={{ barmode: "group", legend: { orientation: "h", y: -0.2 } }}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
