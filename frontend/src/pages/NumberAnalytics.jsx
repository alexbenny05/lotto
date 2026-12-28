import React, { useEffect, useState } from "react";
import { getFullStatistics } from "../api/client";
import FilterBar from "../components/FilterBar";
import PlotlyChart from "../components/PlotlyChart";
import DisclaimerBanner from "../components/DisclaimerBanner";

export default function NumberAnalytics() {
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
      <DisclaimerBanner />
      <FilterBar filters={filters} onChange={setFilters} onApply={load} />

      {loading ? (
        <div className="terminal-card p-8 text-center text-slate-400">
          Computing Pandas/NumPy statistical distributions...
        </div>
      ) : !stats || stats.empty ? (
        <div className="terminal-card p-8 text-center text-slate-500">
          No records match the selected filters.
        </div>
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="terminal-card p-4">
              <div className="text-xs text-slate-400 uppercase">Sample Size</div>
              <div className="text-2xl font-bold font-mono text-white mt-1">
                {stats.sample_size.toLocaleString()}
              </div>
            </div>
            <div className="terminal-card p-4">
              <div className="text-xs text-slate-400 uppercase">Mean Digit Sum</div>
              <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
                {stats.digit_sum_summary.mean}
              </div>
              <div className="text-xs text-slate-500 font-mono">
                Std: {stats.digit_sum_summary.std} · Median: {stats.digit_sum_summary.median}
              </div>
            </div>
            <div className="terminal-card p-4">
              <div className="text-xs text-slate-400 uppercase">Chi-Square (Uniformity)</div>
              <div className="text-2xl font-bold font-mono text-sky-400 mt-1">
                {stats.chi_square_uniformity.statistic}
              </div>
              <div className="text-xs text-slate-500 font-mono">
                p-value: {stats.chi_square_uniformity.p_value}
              </div>
            </div>
            <div className="terminal-card p-4">
              <div className="text-xs text-slate-400 uppercase">Unique-Digit 4D</div>
              <div className="text-2xl font-bold font-mono text-amber-400 mt-1">
                {stats.combination_patterns.unique_digits.percentage}%
              </div>
              <div className="text-xs text-slate-500 font-mono">
                {stats.combination_patterns.unique_digits.count} records
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="terminal-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                Digit Occurrence % (0–9)
              </h3>
              <PlotlyChart
                data={[
                  {
                    x: stats.digit_frequency.map((d) => d.digit),
                    y: stats.digit_frequency.map((d) => d.percentage),
                    type: "bar",
                    marker: { color: "#10B981" },
                    text: stats.digit_frequency.map((d) => `${d.percentage}%`),
                    textposition: "auto",
                  },
                ]}
                layout={{ yaxis: { title: "Percentage (%)", gridcolor: "#1E293B" } }}
              />
            </div>

            <div className="terminal-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                Digit Sum Distribution (0–36)
              </h3>
              <PlotlyChart
                data={[
                  {
                    x: stats.digit_sum_distribution.map((d) => d.sum),
                    y: stats.digit_sum_distribution.map((d) => d.count),
                    type: "bar",
                    marker: { color: "#38BDF8" },
                  },
                ]}
              />
            </div>

            <div className="terminal-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                Odd / Even Split per 4-Digit Number
              </h3>
              <PlotlyChart
                data={[
                  {
                    x: stats.odd_even_patterns.map((o) => o.label),
                    y: stats.odd_even_patterns.map((o) => o.count),
                    type: "bar",
                    marker: { color: "#A855F7" },
                  },
                ]}
              />
            </div>

            <div className="terminal-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                Last Digit (Units) Frequency
              </h3>
              <PlotlyChart
                data={[
                  {
                    x: stats.ending_patterns.last_digit.map((d) => d.digit),
                    y: stats.ending_patterns.last_digit.map((d) => d.count),
                    type: "bar",
                    marker: { color: "#F59E0B" },
                  },
                ]}
              />
            </div>
          </div>

          {/* Prize Category Cosine Similarities */}
          {stats.prize_similarities.length > 0 && (
            <div className="terminal-card p-5">
              <h3 className="text-sm font-semibold text-white mb-3">
                Prize Category Digit-Vector Cosine Similarities
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {stats.prize_similarities.slice(0, 12).map((s, idx) => (
                  <div
                    key={idx}
                    className="px-3 py-2.5 rounded-lg bg-[#070B14] border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <span className="capitalize text-slate-300">
                      {s.prize_a} ↔ {s.prize_b}
                    </span>
                    <span className="font-mono font-bold text-emerald-400">
                      {s.cosine_similarity}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
