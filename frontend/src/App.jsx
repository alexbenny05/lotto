import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import HistoricalResults from "./pages/HistoricalResults";
import NumberAnalytics from "./pages/NumberAnalytics";
import DigitIntelligence from "./pages/DigitIntelligence";
import FourDigitGenerator from "./pages/FourDigitGenerator";
import PrizeWiseAnalysis from "./pages/PrizeWiseAnalysis";
import PatternExplorer from "./pages/PatternExplorer";
import Backtesting from "./pages/Backtesting";
import DataImport from "./pages/DataImport";
import Settings from "./pages/Settings";

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/results" element={<HistoricalResults />} />
          <Route path="/analytics" element={<NumberAnalytics />} />
          <Route path="/digit-intelligence" element={<DigitIntelligence />} />
          <Route path="/generator" element={<FourDigitGenerator />} />
          <Route path="/prize-wise" element={<PrizeWiseAnalysis />} />
          <Route path="/patterns" element={<PatternExplorer />} />
          <Route path="/backtesting" element={<Backtesting />} />
          <Route path="/import" element={<DataImport />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
