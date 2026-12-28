import React, { useEffect, useState } from "react";
import { Menu, Activity } from "lucide-react";
import { getHealth } from "../api/client";

export default function TopBar({ onMenuClick, title }) {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    getHealth()
      .then(setHealth)
      .catch(() => setHealth({ status: "offline" }));
  }, []);

  const isOnline = health?.status === "ok";

  return (
    <header className="h-14 bg-[#0B1120]/90 backdrop-blur border-b border-slate-800/80 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Toggle Menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-white tracking-tight">
            {title || "KERALA LOTTO INTELLIGENCE"}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 text-xs">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0F1623] border border-slate-800">
          <Activity
            className={`w-3.5 h-3.5 ${
              isOnline ? "text-emerald-400" : "text-rose-400"
            }`}
          />
          <span className="text-slate-300 font-mono">
            {isOnline
              ? `API LIVE · ${health.draws_count ?? 0} DRAWS · ${
                  health.database_mode === "mongomock" ? "IN-MEMORY DB" : "MONGODB"
                }`
              : "API OFFLINE"}
          </span>
        </div>
      </div>
    </header>
  );
}
