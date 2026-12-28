import React, { useState } from "react";
import { FlaskConical, AlertCircle } from "lucide-react";
import { LOTTERY_SCHEMES, PRIZE_CATEGORIES, runBacktest } from "../api/client";
import PlotlyChart from "../components/PlotlyChart";
import DisclaimerBanner from "../components/DisclaimerBanner";

export default function Backtesting() {
  const [form, setForm] = useState({
    method: "combined",
    k: 10,
    lottery_name: "all",
    prize_category: "all",
    min_history_draws: 3,
  });
  const [res, setRes] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleRun = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const out = await runBacktest(form);
      setRes(out);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <DisclaimerBanner text="Chronological Walk-Forward Isolation: At each test draw date t, only draws strictly earlier than t are visible to the model. Future draw information is never used." />

      <form onSubmit={handleRun} className="terminal-card p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] uppercase tracking-wider text-slate-400">
              Candidate Method
            </label>
            <select
              className="terminal-input"
              value={form.method}
              onChange={(e) => setForm({ ...form, method: e.target.value })}
            >
              <option value="combined">Combined Ranking</option>
              <option value="positional">Positional Frequency</option>
              <option value="frequency">Digit Frequency</option>
              <option value="ending">Ending Pattern</option>
              <option value="digit_sum">Digit Sum</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] uppercase tracking-wider text-slate-400">
              Top K Candidates
            </label>
            <input
              type="number"
              min={1}
              max={50}
              className="terminal-input font-mono"
              value={form.k}
              onChange={(e) => setForm({ ...form, k: Number(e.target.value) })}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] uppercase tracking-wider text-slate-400">
              Lottery Scheme
            </label>
            <select
              className="terminal-input"
              value={form.lottery_name}
              onChange={(e) => setForm({ ...form, lottery_name: e.target.value })}
            >
              <option value="all">All Schemes</option>
              {LOTTERY_SCHEMES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] uppercase tracking-wider text-slate-400">
              Prize Category
            </label>
            <select
              className="terminal-input capitalize"
              value={form.prize_category}
              onChange={(e) => setForm({ ...form, prize_category: e.target.value })}
            >
              <option value="all">All Prizes</option>
              {PRIZE_CATEGORIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] uppercase tracking-wider text-slate-400">
              Warmup Draws
            </label>
            <input
              type="number"
              min={1}
              max={50}
              className="terminal-input font-mono"
              value={form.min_history_draws}
              onChange={(e) =>
                setForm({ ...form, min_history_draws: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <button type="submit" disabled={loading} className="terminal-btn-primary flex items-center gap-2">
          <FlaskConical className="w-4 h-4" />
          {loading ? "Running Walk-Forward Backtest..." : "Run Chronological Backtest"}
        </button>
      </form>

      {res && !res.ok && (
        <div className="terminal-card p-5 border-rose-500/40 flex items-center gap-3 text-sm text-rose-300">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{res.error}</span>
        </div>
      )}

      {res && res.ok && (
        <>
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 text-xs text-sky-200">
            <span className="font-bold uppercase tracking-wider text-sky-300 block mb-1">
              Scientific Backtest Verdict
            </span>
            {res.honest_verdict}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Model Metrics */}
            <div className="terminal-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider">
                Statistical Model ({res.method})
              </h3>
              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800">
                  <div className="text-slate-400">Exact Match Rate</div>
                  <div className="text-lg font-bold text-white mt-1">
                    {res.model_metrics.exact_match_rate_pct}%
                  </div>
                  <div className="text-[10px] text-slate-500">
                    95% CI: [{res.model_metrics.exact_ci_95.join("%, ")}%]
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800">
                  <div className="text-slate-400">2-Digit Ending Rate</div>
                  <div className="text-lg font-bold text-emerald-400 mt-1">
                    {res.model_metrics.two_digit_ending_rate_pct}%
                  </div>
                  <div className="text-[10px] text-slate-500">
                    95% CI: [{res.model_metrics.two_digit_ci_95.join("%, ")}%]
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800">
                  <div className="text-slate-400">3-Digit Ending Rate</div>
                  <div className="text-lg font-bold text-sky-400 mt-1">
                    {res.model_metrics.three_digit_ending_rate_pct}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800">
                  <div className="text-slate-400">Precision@{res.k} (2D)</div>
                  <div className="text-lg font-bold text-white mt-1">
                    {res.model_metrics.precision_at_k_two_digit_pct}%
                  </div>
                </div>
              </div>
            </div>

            {/* Random Baseline */}
            <div className="terminal-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
                Random Selection Baseline (Sample Size: {res.sample_size_trials})
              </h3>
              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800">
                  <div className="text-slate-400">Exact Match Rate</div>
                  <div className="text-lg font-bold text-white mt-1">
                    {res.random_metrics.exact_match_rate_pct}%
                  </div>
                  <div className="text-[10px] text-slate-500">
                    95% CI: [{res.random_metrics.exact_ci_95.join("%, ")}%]
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800">
                  <div className="text-slate-400">2-Digit Ending Rate</div>
                  <div className="text-lg font-bold text-amber-400 mt-1">
                    {res.random_metrics.two_digit_ending_rate_pct}%
                  </div>
                  <div className="text-[10px] text-slate-500">
                    95% CI: [{res.random_metrics.two_digit_ci_95.join("%, ")}%]
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800">
                  <div className="text-slate-400">3-Digit Ending Rate</div>
                  <div className="text-lg font-bold text-slate-300 mt-1">
                    {res.random_metrics.three_digit_ending_rate_pct}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800">
                  <div className="text-slate-400">Evaluated Draws</div>
                  <div className="text-lg font-bold text-white mt-1">
                    {res.evaluated_draws}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Timeline Chart */}
          <div className="terminal-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              Chronological 2-Digit Ending Hits per Draw: Model vs Random
            </h3>
            <PlotlyChart
              data={[
                {
                  name: "Model 2D Hits",
                  x: res.timeline.map((t) => t.draw_date),
                  y: res.timeline.map((t) => t.model_l2_hits),
                  type: "scatter",
                  mode: "lines+markers",
                  line: { color: "#10B981" },
                },
                {
                  name: "Random 2D Hits",
                  x: res.timeline.map((t) => t.draw_date),
                  y: res.timeline.map((t) => t.random_l2_hits),
                  type: "scatter",
                  mode: "lines+markers",
                  line: { color: "#F59E0B", dash: "dot" },
                },
              ]}
              layout={{ legend: { orientation: "h", y: -0.2 } }}
            />
          </div>
        </>
      )}
    </div>
  );
}
