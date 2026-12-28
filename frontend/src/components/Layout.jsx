import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

const TITLES = {
  "/": "Executive Analytics Dashboard",
  "/results": "Historical Results Database",
  "/analytics": "Number Analytics & Distribution Engine",
  "/digit-intelligence": "Digit Intelligence & Positional Heatmaps",
  "/generator": "FOUR-DIGIT NUMBER INTELLIGENCE",
  "/prize-wise": "Prize-Wise Statistical Analysis",
  "/patterns": "Pattern Explorer",
  "/backtesting": "Chronological Backtesting Lab",
  "/import": "Data Collection & Import Center",
  "/settings": "Model Weights & System Settings",
};

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const title = TITLES[location.pathname] || "KERALA LOTTO INTELLIGENCE";

  return (
    <div className="min-h-screen flex bg-[#070B14] text-slate-100">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar onMenuClick={() => setSidebarOpen(true)} title={title} />
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
