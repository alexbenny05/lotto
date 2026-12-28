import React from "react";

export default function StatCard({ label, value, subtext, accent = "emerald", icon: Icon }) {
  const accentMap = {
    emerald: "text-emerald-400 border-emerald-500/20 bg-emerald-500/10",
    amber: "text-amber-400 border-amber-500/20 bg-amber-500/10",
    sky: "text-sky-400 border-sky-500/20 bg-sky-500/10",
    rose: "text-rose-400 border-rose-500/20 bg-rose-500/10",
  };

  return (
    <div className="terminal-card p-4 flex flex-col justify-between hover:border-slate-700 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
          {label}
        </span>
        {Icon && (
          <div className={`p-1.5 rounded-lg border ${accentMap[accent] || accentMap.emerald}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="mt-3 text-2xl font-bold font-mono text-white tracking-tight">
        {value ?? "—"}
      </div>
      {subtext && (
        <div className="mt-1 text-xs text-slate-400 truncate">{subtext}</div>
      )}
    </div>
  );
}
