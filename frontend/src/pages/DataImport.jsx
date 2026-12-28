import React, { useEffect, useState } from "react";
import {
  Globe,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  FileSpreadsheet,
} from "lucide-react";
import {
  discoverOfficialPdfs,
  fetchOfficialPdf,
  getImportLogs,
  LOTTERY_SCHEMES,
  PRIZE_CATEGORIES,
  submitManualImport,
  uploadImportFile,
} from "../api/client";

export default function DataImport() {
  const [file, setFile] = useState(null);
  const [defaultScheme, setDefaultScheme] = useState("");
  const [preview, setPreview] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const [officialUrl, setOfficialUrl] = useState("https://statelottery.kerala.gov.in/");
  const [discoveredLinks, setDiscoveredLinks] = useState([]);
  const [directPdfUrl, setDirectPdfUrl] = useState("");

  const [manualForm, setManualForm] = useState({
    draw_date: "",
    lottery_name: "Sthree Sakthi",
    draw_number: "",
    prize_category: "fourth",
    ticket_number: "",
    prize_amount: "",
    source_url: "",
  });

  const [logs, setLogs] = useState([]);

  const loadLogs = () => {
    getImportLogs().then((d) => setLogs(d.logs || [])).catch(() => {});
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const handleFilePreview = async () => {
    if (!file) return;
    setLoading(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await uploadImportFile(file, "preview", defaultScheme);
      setPreview(res);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileCommit = async () => {
    if (!file) return;
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await uploadImportFile(file, "commit", defaultScheme);
      setStatusMsg(
        `Imported ${res.inserted_records} new records (${res.duplicate_records} duplicates skipped, ${res.invalid_records} invalid).`
      );
      setPreview(null);
      setFile(null);
      loadLogs();
    } catch (err) {
      setErrorMsg(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDiscover = async () => {
    setLoading(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await discoverOfficialPdfs(officialUrl);
      if (!res.ok) {
        setErrorMsg(res.error);
      } else {
        setDiscoveredLinks(res.links || []);
        setStatusMsg(res.message);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFetchPdf = async (url, commit = true) => {
    setLoading(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetchOfficialPdf(url, commit);
      if (!res.ok) {
        setErrorMsg(res.error);
      } else if (commit) {
        setStatusMsg(
          `Official PDF imported: ${res.inserted_records} inserted, ${res.duplicate_records} duplicates.`
        );
        loadLogs();
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await submitManualImport(manualForm, "commit");
      if (res.inserted_records > 0) {
        setStatusMsg(`Manual record saved (${manualForm.ticket_number}).`);
        setManualForm({ ...manualForm, ticket_number: "" });
        loadLogs();
      } else {
        setErrorMsg(res.errors?.join("; ") || "Record was a duplicate or invalid.");
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadCsvTemplate = () => {
    const csv =
      "draw_date,lottery_name,draw_number,prize_category,ticket_number,prize_amount,source_url\n";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kerala_lottery_import_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 flex items-center gap-2 text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 flex items-center gap-2 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* File Upload */}
        <div className="terminal-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UploadCloud className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-semibold text-white">
                Upload PDF, CSV, Excel, or JSON
              </h2>
            </div>
            <button
              onClick={downloadCsvTemplate}
              className="text-xs text-emerald-400 hover:underline flex items-center gap-1"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> CSV Template
            </button>
          </div>
          <p className="text-xs text-slate-400">
            Ticket numbers are parsed as strings to preserve leading zeros (e.g.{" "}
            <span className="font-mono text-slate-200">0042</span>).
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="file"
              accept=".pdf,.csv,.xlsx,.xls,.json"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setPreview(null);
              }}
              className="terminal-input text-xs file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:bg-emerald-500/20 file:text-emerald-300"
            />
            <select
              className="terminal-input"
              value={defaultScheme}
              onChange={(e) => setDefaultScheme(e.target.value)}
            >
              <option value="">Auto-detect Scheme (for PDF)</option>
              {LOTTERY_SCHEMES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-3">
            <button
              disabled={!file || loading}
              onClick={handleFilePreview}
              className="terminal-btn-secondary"
            >
              Preview &amp; Check Duplicates
            </button>
            <button
              disabled={!file || loading}
              onClick={handleFileCommit}
              className="terminal-btn-primary"
            >
              Import to Database
            </button>
          </div>
        </div>

        {/* Official Website Collector */}
        <div className="terminal-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-sky-400" />
            <h2 className="text-base font-semibold text-white">
              Official Website Collector
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Collect publicly accessible result PDFs from{" "}
            <span className="font-mono text-slate-200">
              statelottery.kerala.gov.in
            </span>
            . Respects robots.txt; manual import always remains available if blocked.
          </p>

          <div className="flex gap-2">
            <input
              type="url"
              className="terminal-input flex-1 font-mono text-xs"
              value={officialUrl}
              onChange={(e) => setOfficialUrl(e.target.value)}
            />
            <button
              disabled={loading}
              onClick={handleDiscover}
              className="terminal-btn-secondary"
            >
              Discover PDFs
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="url"
              placeholder="Direct official PDF URL (https://.../*.pdf)"
              className="terminal-input flex-1 font-mono text-xs"
              value={directPdfUrl}
              onChange={(e) => setDirectPdfUrl(e.target.value)}
            />
            <button
              disabled={!directPdfUrl || loading}
              onClick={() => handleFetchPdf(directPdfUrl, true)}
              className="terminal-btn-primary"
            >
              Fetch &amp; Import
            </button>
          </div>

          {discoveredLinks.length > 0 && (
            <div className="max-h-40 overflow-y-auto space-y-1.5 pt-2 border-t border-slate-800">
              {discoveredLinks.map((lk, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-2 text-xs bg-[#070B14] px-3 py-2 rounded-lg border border-slate-800"
                >
                  <span className="truncate text-slate-300">{lk.title}</span>
                  <button
                    onClick={() => handleFetchPdf(lk.url, true)}
                    className="text-emerald-400 hover:underline shrink-0"
                  >
                    Import PDF
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Preview Table */}
      {preview && (
        <div className="terminal-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              Import Preview: {preview.filename}
            </h3>
            <div className="flex gap-3 text-xs font-mono">
              <span className="text-emerald-400">New: {preview.valid_new}</span>
              <span className="text-amber-400">Duplicates: {preview.duplicates}</span>
              <span className="text-rose-400">Invalid: {preview.invalid}</span>
            </div>
          </div>
          <div className="overflow-x-auto max-h-64">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#070B14] text-slate-400 uppercase">
                <tr>
                  <th className="px-3 py-2">Row</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Scheme</th>
                  <th className="px-3 py-2">Draw</th>
                  <th className="px-3 py-2">Prize</th>
                  <th className="px-3 py-2">Ticket</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {preview.records.slice(0, 100).map((r) => (
                  <tr key={r.row_index}>
                    <td className="px-3 py-1.5 font-mono text-slate-500">{r.row_index}</td>
                    <td className="px-3 py-1.5 font-mono">{r.draw_date || "—"}</td>
                    <td className="px-3 py-1.5">{r.lottery_name}</td>
                    <td className="px-3 py-1.5 font-mono">{r.draw_number}</td>
                    <td className="px-3 py-1.5 capitalize">{r.prize_category}</td>
                    <td className="px-3 py-1.5 font-mono font-bold">{r.ticket_number}</td>
                    <td className="px-3 py-1.5">
                      {!r.is_valid ? (
                        <span className="text-rose-400">{r.errors.join(", ")}</span>
                      ) : r.is_duplicate ? (
                        <span className="text-amber-400">Duplicate</span>
                      ) : (
                        <span className="text-emerald-400">Ready</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manual Entry Form */}
      <form onSubmit={handleManualSubmit} className="terminal-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <PlusCircle className="w-5 h-5 text-emerald-400" />
          <h2 className="text-base font-semibold text-white">Manual Result Entry</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="date"
            required
            className="terminal-input"
            value={manualForm.draw_date}
            onChange={(e) => setManualForm({ ...manualForm, draw_date: e.target.value })}
          />
          <select
            className="terminal-input"
            value={manualForm.lottery_name}
            onChange={(e) => setManualForm({ ...manualForm, lottery_name: e.target.value })}
          >
            {LOTTERY_SCHEMES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Draw No (e.g. SS-412)"
            className="terminal-input font-mono"
            value={manualForm.draw_number}
            onChange={(e) => setManualForm({ ...manualForm, draw_number: e.target.value })}
          />
          <select
            className="terminal-input capitalize"
            value={manualForm.prize_category}
            onChange={(e) => setManualForm({ ...manualForm, prize_category: e.target.value })}
          >
            {PRIZE_CATEGORIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Ticket No (e.g. SA 123456 or 0042)"
            className="terminal-input font-mono"
            value={manualForm.ticket_number}
            onChange={(e) => setManualForm({ ...manualForm, ticket_number: e.target.value })}
          />
          <input
            type="text"
            placeholder="Prize Amount (optional)"
            className="terminal-input font-mono"
            value={manualForm.prize_amount}
            onChange={(e) => setManualForm({ ...manualForm, prize_amount: e.target.value })}
          />
          <input
            type="url"
            placeholder="Official Source URL (optional)"
            className="terminal-input lg:col-span-2"
            value={manualForm.source_url}
            onChange={(e) => setManualForm({ ...manualForm, source_url: e.target.value })}
          />
        </div>
        <button type="submit" disabled={loading} className="terminal-btn-primary">
          Save Manual Entry
        </button>
      </form>

      {/* Import Logs */}
      <div className="terminal-card p-5 space-y-3">
        <h3 className="text-sm font-semibold text-white">Recent Import Logs</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#070B14] text-slate-400 uppercase">
              <tr>
                <th className="px-3 py-2">Timestamp</th>
                <th className="px-3 py-2">Source</th>
                <th className="px-3 py-2">File / URL</th>
                <th className="px-3 py-2">Inserted</th>
                <th className="px-3 py-2">Duplicates</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-4 text-center text-slate-500">
                    No imports recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((lg, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 font-mono text-slate-400">
                      {lg.created_at?.slice(0, 19).replace("T", " ")}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-200">{lg.source_type}</td>
                    <td className="px-3 py-2 truncate max-w-[220px] text-slate-300">
                      {lg.filename || lg.source_url || "Manual"}
                    </td>
                    <td className="px-3 py-2 font-mono text-emerald-400">
                      {lg.inserted_records}
                    </td>
                    <td className="px-3 py-2 font-mono text-amber-400">
                      {lg.duplicate_records}
                    </td>
                    <td className="px-3 py-2 capitalize">{lg.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
