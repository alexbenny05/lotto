import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Database,
  Layers,
  Calendar,
  Hash,
  TrendingUp,
  TrendingDown,
  Award,
  UploadCloud,
} from "lucide-react";
import { getDashboardSummary } from "../api/client";
import StatCard from "../components/StatCard";
import PlotlyChart from "../components/PlotlyChart";
import DisclaimerBanner from "../components/DisclaimerBanner";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getDashboardSummary()
      .then(setData)
      .catch((err) => setError(err.message || "Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="terminal-card p-8 text-center text-slate-400 font-mono">
        Loading statistical terminal...
      </div>
    );
  }

  if (error) {
    return (
      <div className="terminal-card p-6 border-rose-500/40 text-rose-300">
        Error loading dashboard: {error}
      </div>
    );
  }

  if (!data || data.empty) {
    return (
      <div className="space-y-6">
        <DisclaimerBanner />
        <div className="terminal-card p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto">
            <UploadCloud className="w-6 h-6 text-emerald-400" />
          </div>
          <h2 className="text-xl font-bold text-white">
            No Historical Lottery Data Imported Yet
          </h2>
          <p className="text-sm text-slate-400 max-w-xl mx-auto">
            KERALA LOTTO INTELLIGENCE never fabricates historical results. Import
            official Kerala State Lottery PDFs, CSV/Excel/JSON files, or collect
            directly from{" "}
            <span className="text-emerald-400 font-mono">
              statelottery.kerala.gov.in
            </span>{" "}
            to populate the analytics engine.
          </p>
          <div className="pt-2">
            <Link to="/import" className="terminal-btn-primary inline-block">
              Go to Data Import Center
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { charts } = data;

  return (
    <div className="space-y-6">
      <DisclaimerBanner />

      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Draws"
          value={data.total_draws?.toLocaleString()}
          subtext={`${data.total_schemes} active schemes`}
          icon={Layers}
        />
        <StatCard
          label="Total Result Records"
          value={data.total_results?.toLocaleString()}
          subtext={
            data.date_range?.min
              ? `${data.date_range.min} → ${data.date_range.max}`
              : "No date range"
          }
          icon={Database}
          accent="sky"
        />
        <StatCard
          label="Latest Imported Draw"
          value={data.latest_draw?.draw_number || "—"}
          subtext={
            data.latest_draw
              ? `${data.latest_draw.lottery_name} (${data.latest_draw.draw_date})`
              : "—"
          }
          icon={Calendar}
        />
        <StatCard
          label="Lottery Schemes"
          value={data.total_schemes}
          subtext={data.schemes?.slice(0, 3).join(", ")}
          icon={Award}
          accent="amber"
        />
      </div>

      {/* Statistical Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Most Frequent Digit"
          value={data.most_frequent_digit?.digit ?? "—"}
          subtext={`${data.most_frequent_digit?.count ?? 0} occurrences`}
          icon={TrendingUp}
        />
        <StatCard
          label="Least Frequent Digit"
          value={data.least_frequent_digit?.digit ?? "—"}
          subtext={`${data.least_frequent_digit?.count ?? 0} occurrences`}
          icon={TrendingDown}
          accent="rose"
        />
        <StatCard
          label="Top 2-Digit Ending"
          value={data.most_frequent_two_digit_ending?.ending ?? "—"}
          subtext={`${data.most_frequent_two_digit_ending?.count ?? 0} hits`}
          icon={Hash}
          accent="sky"
        />
        <StatCard
          label="Top 3-Digit Ending"
          value={data.most_frequent_three_digit_ending?.ending ?? "—"}
          subtext={`${data.most_frequent_three_digit_ending?.count ?? 0} hits`}
          icon={Hash}
          accent="amber"
        />
      </div>

      {/* Interactive Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="terminal-card p-4">
          <h3 className="text-sm font-semibold text-white mb-2">
            Digit Frequency (0–9)
          </h3>
          <PlotlyChart
            data={[
              {
                x: charts.digit_frequency.map((d) => `Digit ${d.digit}`),
                y: charts.digit_frequency.map((d) => d.count),
                type: "bar",
                marker: { color: "#10B981" },
                text: charts.digit_frequency.map((d) => `${d.percentage}%`),
                textposition: "auto",
              },
            ]}
          />
        </div>

        <div className="terminal-card p-4">
          <h3 className="text-sm font-semibold text-white mb-2">
            Last Two-Digit Ending Frequency (Top 15)
          </h3>
          <PlotlyChart
            data={[
              {
                x: charts.last_two_digit_frequency.map((d) => d.ending),
                y: charts.last_two_digit_frequency.map((d) => d.count),
                type: "bar",
                marker: { color: "#38BDF8" },
              },
            ]}
          />
        </div>

        <div className="terminal-card p-4">
          <h3 className="text-sm font-semibold text-white mb-2">
            Monthly Result Distribution
          </h3>
          <PlotlyChart
            data={[
              {
                x: charts.monthly_distribution.map((m) => m.month),
                y: charts.monthly_distribution.map((m) => m.count),
                type: "scatter",
                mode: "lines+markers",
                line: { color: "#10B981", width: 2.5 },
                marker: { color: "#34D399", size: 6 },
              },
            ]}
          />
        </div>

        <div className="terminal-card p-4">
          <h3 className="text-sm font-semibold text-white mb-2">
            Lottery-Wise Distribution
          </h3>
          <PlotlyChart
            data={[
              {
                x: charts.lottery_distribution.map((l) => l.lottery_name),
                y: charts.lottery_distribution.map((l) => l.count),
                type: "bar",
                marker: { color: "#F59E0B" },
              },
            ]}
          />
        </div>

        <div className="terminal-card p-4">
          <h3 className="text-sm font-semibold text-white mb-2">
            Prize-Wise Distribution
          </h3>
          <PlotlyChart
            data={[
              {
                x: charts.prize_distribution.map((p) => p.prize_category.toUpperCase()),
                y: charts.prize_distribution.map((p) => p.count),
                type: "bar",
                marker: { color: "#A855F7" },
              },
            ]}
          />
        </div>

        <div className="terminal-card p-4">
          <h3 className="text-sm font-semibold text-white mb-2">
            Odd vs Even Digit Distribution
          </h3>
          <PlotlyChart
            data={[
              {
                labels: charts.odd_even_distribution.map((o) => o.label),
                values: charts.odd_even_distribution.map((o) => o.count),
                type: "pie",
                hole: 0.45,
                marker: { colors: ["#10B981", "#3B82F6"] },
              },
            ]}
            layout={{ showlegend: true, legend: { orientation: "h", y: -0.15 } }}
          />
        </div>
      </div>
    </div>
  );
}
