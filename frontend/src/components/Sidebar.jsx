import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Database,
  BarChart3,
  Grid3X3,
  Sparkles,
  Award,
  Compass,
  FlaskConical,
  UploadCloud,
  Settings,
  TrendingUp,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/results", label: "Historical Results", icon: Database },
  { to: "/analytics", label: "Number Analytics", icon: BarChart3 },
  { to: "/digit-intelligence", label: "Digit Intelligence", icon: Grid3X3 },
  { to: "/generator", label: "Four-Digit Generator", icon: Sparkles },
  { to: "/prize-wise", label: "Prize-Wise Analysis", icon: Award },
  { to: "/patterns", label: "Pattern Explorer", icon: Compass },
  { to: "/backtesting", label: "Backtesting", icon: FlaskConical },
  { to: "/import", label: "Data Import", icon: UploadCloud },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0B1120] border-r border-slate-800/80 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-5 py-5 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="text-xs font-bold tracking-wider text-emerald-400 uppercase">
                Kerala Lotto
              </div>
              <div className="text-sm font-bold text-white tracking-tight">
                INTELLIGENCE
              </div>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-400 leading-snug">
            Historical Lottery Analytics &amp; Statistical Insights.
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent"
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800/80 text-[11px] text-slate-500">
          <div className="flex items-center justify-between">
            <span>Statistical Engine</span>
            <span className="text-emerald-400 font-mono">v1.0</span>
          </div>
          <div className="mt-1 text-slate-600">
            Scores ≠ Winning Probabilities
          </div>
        </div>
      </aside>
    </>
  );
}
