import React, { useEffect, useState } from "react";
import { getFullStatistics } from "../api/client";
import FilterBar from "../components/FilterBar";
import PlotlyChart from "../components/PlotlyChart";

export default function PatternExplorer() {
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

  const patterns = stats?.combination_patterns;

  return (
    <div className="space-y-6">
      <FilterBar filters={filters} onChange={setFilters} onApply={load} />

      {loading ? (
        <div className="terminal-card p-8 text-center text-slate-400">
          Scanning historical combinations...
        </div>
      ) : !stats || stats.empty ? (
        <div className="terminal-card p-8 text-center text-slate-500">
          No records match the selected filters.
        </div>
      ) : (
        <>
          {/* Combination Pattern Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { key: "repeated_pairs", label: "Repeated Pairs" },
              { key: "repeated_triplets", label: "Repeated Triplets" },
              { key: "doubles", label: "Doubles (≥2 same)" },
              { key: "triples", label: "Triples (≥3 same)" },
              { key: "sequential", label: "Sequential (e.g. 1234)" },
              { key: "reverse_sequential", label: "Reverse Seq (e.g. 4321)" },
              { key: "palindromes", label: "Palindromes (e.g. 1221)" },
              { key: "unique_digits", label: "All Unique Digits" },
            ].map(({ key, label }) => {
              const p = patterns[key];
              return (
                <div key={key} className="terminal-card p-4 space-y-2">
                  <div className="text-xs uppercase tracking-wider text-slate-400">
                    {label}
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-bold font-mono text-white">
                      {p.count}
                    </span>
                    <span className="text-xs font-mono text-emerald-400">
                      {p.percentage}%
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {p.examples.slice(0, 6).map((ex) => (
                      <span
                        key={ex}
                        className="px-1.5 py-0.5 rounded bg-[#070B14] border border-slate-800 text-[11px] font-mono text-slate-300"
                      >
                        {ex}
                      </span>
                    ))}
                    {p.examples.length === 0 && (
                      <span className="text-[11px] text-slate-600">None observed</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Ending Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="terminal-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                Most Frequent 2-Digit Endings
              </h3>
              <PlotlyChart
                data={[
                  {
                    x: stats.ending_patterns.last_two_digits.map((e) => e.ending),
                    y: stats.ending_patterns.last_two_digits.map((e) => e.count),
                    type: "bar",
                    marker: { color: "#10B981" },
                  },
                ]}
              />
            </div>

            <div className="terminal-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                Most Frequent 3-Digit Endings
              </h3>
              <PlotlyChart
                data={[
                  {
                    x: stats.ending_patterns.last_three_digits.map((e) => e.ending),
                    y: stats.ending_patterns.last_three_digits.map((e) => e.count),
                    type: "bar",
                    marker: { color: "#38BDF8" },
                  },
                ]}
              />
            </div>
          </div>

          {/* Repeated Numbers Across Draws */}
          <div className="terminal-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white">
              Repeated 4-Digit Numbers Across Draws
            </h3>
            {stats.repeated_winning_numbers.length === 0 ? (
              <p className="text-xs text-slate-500">
                No repeated 4-digit numbers found in the selected filter range.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                {stats.repeated_winning_numbers.map((r) => (
                  <div
                    key={r.four_digit}
                    className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 flex items-center justify-between text-xs font-mono"
                  >
                    <span className="text-emerald-400 font-bold">{r.four_digit}</span>
                    <span className="text-slate-400">{r.count}×</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
