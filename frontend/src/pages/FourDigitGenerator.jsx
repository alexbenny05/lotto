import React, { useState } from "react";
import { Sparkles, Info } from "lucide-react";
import {
  generateCandidates,
  LOTTERY_SCHEMES,
  PRIZE_CATEGORIES,
} from "../api/client";
import DisclaimerBanner from "../components/DisclaimerBanner";

const METHODS = [
  { value: "combined", label: "Combined Statistical Ranking" },
  { value: "positional", label: "Position-Based Frequency" },
  { value: "frequency", label: "Historical Digit Frequency" },
  { value: "ending", label: "Ending-Pattern Based" },
  { value: "digit_sum", label: "Digit-Sum Based" },
  { value: "random", label: "Random Baseline Generation" },
];

export default function FourDigitGenerator() {
  const [config, setConfig] = useState({
    lottery_name: "all",
    prize_category: "all",
    start_date: "",
    end_date: "",
    method: "combined",
    num_candidates: 10,
    allow_repeated_digits: true,
    allow_consecutive_digits: true,
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await generateCandidates(config);
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            FOUR-DIGIT NUMBER INTELLIGENCE
          </h2>
          <p className="text-xs text-slate-400">
            Statistically ranked 4-digit candidate combinations derived from historical Kerala lottery distributions.
          </p>
        </div>
      </div>

      <DisclaimerBanner
        text={
          result?.disclaimer ||
          "IMPORTANT: Statistical ranking scores are NOT winning probabilities. Fair lottery draws are independent random events; historical patterns cannot predict future draws."
        }
      />

      {/* Configuration Panel */}
      <form onSubmit={handleGenerate} className="terminal-card p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] uppercase tracking-wider text-slate-400">
              Ranking Method
            </label>
            <select
              className="terminal-input"
              value={config.method}
              onChange={(e) => setConfig({ ...config, method: e.target.value })}
            >
              {METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] uppercase tracking-wider text-slate-400">
              Lottery Scheme
            </label>
            <select
              className="terminal-input"
              value={config.lottery_name}
              onChange={(e) => setConfig({ ...config, lottery_name: e.target.value })}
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
              value={config.prize_category}
              onChange={(e) => setConfig({ ...config, prize_category: e.target.value })}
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
              Candidates Count
            </label>
            <input
              type="number"
              min={1}
              max={50}
              className="terminal-input font-mono"
              value={config.num_candidates}
              onChange={(e) =>
                setConfig({ ...config, num_candidates: Number(e.target.value) })
              }
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] uppercase tracking-wider text-slate-400">
              Start Date
            </label>
            <input
              type="date"
              className="terminal-input"
              value={config.start_date}
              onChange={(e) => setConfig({ ...config, start_date: e.target.value })}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] uppercase tracking-wider text-slate-400">
              End Date
            </label>
            <input
              type="date"
              className="terminal-input"
              value={config.end_date}
              onChange={(e) => setConfig({ ...config, end_date: e.target.value })}
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 pt-5 cursor-pointer">
            <input
              type="checkbox"
              checked={config.allow_repeated_digits}
              onChange={(e) =>
                setConfig({ ...config, allow_repeated_digits: e.target.checked })
              }
              className="accent-emerald-500"
            />
            Allow Repeated Digits
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-300 pt-5 cursor-pointer">
            <input
              type="checkbox"
              checked={config.allow_consecutive_digits}
              onChange={(e) =>
                setConfig({ ...config, allow_consecutive_digits: e.target.checked })
              }
              className="accent-emerald-500"
            />
            Allow Consecutive Digits
          </label>
        </div>

        <button type="submit" disabled={loading} className="terminal-btn-primary flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          {loading ? "Generating Candidates..." : "Generate Ranked Candidates"}
        </button>
      </form>

      {/* Candidate Results */}
      {result && (
        <>
          <div className="terminal-card overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <span className="text-sm font-semibold text-white">
                Top {result.candidates.length} Ranked Candidates
              </span>
              <span className="text-xs font-mono text-slate-400">
                Historical Sample: {result.sample_size.toLocaleString()} records
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#070B14] text-slate-400 uppercase border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">4-Digit</th>
                    <th className="px-4 py-3">Ranking Score</th>
                    <th className="px-4 py-3">Digit Freq</th>
                    <th className="px-4 py-3">Pos Freq</th>
                    <th className="px-4 py-3">Digit Sum</th>
                    <th className="px-4 py-3">Odd / Even</th>
                    <th className="px-4 py-3">Last-2 Freq</th>
                    <th className="px-4 py-3">Last-3 Freq</th>
                    <th className="px-4 py-3">Hist. Similarity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {result.candidates.map((c, idx) => (
                    <tr key={c.four_digit} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-mono text-slate-400">#{idx + 1}</td>
                      <td className="px-4 py-3 font-mono text-base font-bold text-emerald-400">
                        {c.four_digit}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-white">
                        {c.score}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {c.digit_frequency_score}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {c.positional_frequency_score}
                      </td>
                      <td className="px-4 py-3 font-mono text-sky-400">{c.digit_sum}</td>
                      <td className="px-4 py-3 text-slate-300">{c.odd_even}</td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {c.last_two} ({c.last_two_count} / {c.last_two_pct}%)
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {c.last_three} ({c.last_three_count} / {c.last_three_pct}%)
                      </td>
                      <td className="px-4 py-3 font-mono text-amber-400">
                        {c.historical_similarity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Transparent Scoring Methodology */}
          <div className="terminal-card p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Info className="w-4 h-4 text-emerald-400" />
              Transparent Scoring Methodology
            </div>
            <div className="text-xs font-mono text-emerald-300 bg-[#070B14] px-3 py-2 rounded-lg border border-slate-800">
              {result.methodology.formula}
            </div>
            <ul className="list-disc list-inside text-xs text-slate-400 space-y-1 pt-1">
              {result.methodology.components.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
