import React, { useEffect, useState } from "react";
import { Download, Eye, X, ExternalLink } from "lucide-react";
import { getDraws, getDrawDetail, getExportUrl, getResults } from "../api/client";
import FilterBar from "../components/FilterBar";

export default function HistoricalResults() {
  const [filters, setFilters] = useState({
    lottery_name: "all",
    prize_category: "all",
    start_date: "",
    end_date: "",
    search: "",
  });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ total: 0, pages: 0, items: [] });
  const [draws, setDraws] = useState([]);
  const [selectedDraw, setSelectedDraw] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = (targetPage = page) => {
    setLoading(true);
    Promise.all([
      getResults({ ...filters, page: targetPage, limit: 50 }),
      getDraws({ lottery_name: filters.lottery_name }),
    ])
      .then(([resData, drawData]) => {
        setData(resData);
        setDraws(drawData.draws || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(1);
  }, []);

  const handleApply = () => {
    setPage(1);
    load(1);
  };

  const openDraw = (drawId) => {
    getDrawDetail(drawId).then(setSelectedDraw);
  };

  return (
    <div className="space-y-6">
      <FilterBar filters={filters} onChange={setFilters} showSearch onApply={handleApply}>
        <a
          href={getExportUrl("csv", filters)}
          className="terminal-btn-secondary flex items-center gap-1.5"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          CSV
        </a>
        <a
          href={getExportUrl("excel", filters)}
          className="terminal-btn-secondary flex items-center gap-1.5"
        >
          <Download className="w-4 h-4 text-sky-400" />
          Excel
        </a>
      </FilterBar>

      {/* Draws Summary Strip */}
      {draws.length > 0 && (
        <div className="terminal-card p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Recent Imported Draws ({draws.length})
          </h3>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {draws.slice(0, 15).map((d) => (
              <button
                key={d.id}
                onClick={() => openDraw(d.id)}
                className="shrink-0 px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 hover:border-emerald-500/50 text-left transition-colors"
              >
                <div className="text-xs font-mono font-bold text-emerald-400">
                  {d.draw_number}
                </div>
                <div className="text-[11px] text-slate-300">{d.lottery_name}</div>
                <div className="text-[10px] text-slate-500 font-mono">{d.draw_date}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results Table */}
      <div className="terminal-card overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <span className="text-sm font-semibold text-white">
            Winning Number Records ({data.total.toLocaleString()})
          </span>
          <span className="text-xs text-slate-400 font-mono">
            Page {page} of {Math.max(1, data.pages)}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070B14] text-slate-400 uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Draw Date</th>
                <th className="px-4 py-3">Lottery</th>
                <th className="px-4 py-3">Draw No</th>
                <th className="px-4 py-3">Prize</th>
                <th className="px-4 py-3">Ticket Number</th>
                <th className="px-4 py-3">4-Digit</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                    Loading records...
                  </td>
                </tr>
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                    No matching records found.
                  </td>
                </tr>
              ) : (
                data.items.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-slate-300">{row.draw_date}</td>
                    <td className="px-4 py-2.5 text-white font-medium">{row.lottery_name}</td>
                    <td className="px-4 py-2.5 font-mono text-emerald-400">{row.draw_number}</td>
                    <td className="px-4 py-2.5 capitalize text-slate-300">{row.prize_category}</td>
                    <td className="px-4 py-2.5 font-mono font-bold text-white">
                      {row.ticket_number}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-sky-400">{row.four_digit}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-300">
                      {row.prize_amount || "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          row.verification_status === "verified"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {row.verification_status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <button
                        onClick={() => openDraw(row.draw_id)}
                        className="text-slate-400 hover:text-emerald-400"
                        title="View Draw Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data.pages > 1 && (
          <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-end gap-2">
            <button
              disabled={page <= 1}
              onClick={() => {
                const p = page - 1;
                setPage(p);
                load(p);
              }}
              className="terminal-btn-secondary py-1 px-3 text-xs"
            >
              Prev
            </button>
            <button
              disabled={page >= data.pages}
              onClick={() => {
                const p = page + 1;
                setPage(p);
                load(p);
              }}
              className="terminal-btn-secondary py-1 px-3 text-xs"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Draw Details Modal */}
      {selectedDraw && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="terminal-card max-w-3xl w-full max-h-[85vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">
                  {selectedDraw.draw.lottery_name} —{" "}
                  <span className="text-emerald-400 font-mono">
                    {selectedDraw.draw.draw_number}
                  </span>
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  Date: {selectedDraw.draw.draw_date} · Status:{" "}
                  {selectedDraw.draw.verification_status}
                </p>
              </div>
              <button
                onClick={() => setSelectedDraw(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3">
              {selectedDraw.draw.source_url && (
                <a
                  href={selectedDraw.draw.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:underline"
                >
                  Official Source <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedDraw.results.map((r, i) => (
                  <div
                    key={i}
                    className="px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <span className="capitalize text-slate-400">{r.prize_category}</span>
                    <span className="font-mono font-bold text-white">{r.ticket_number}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
