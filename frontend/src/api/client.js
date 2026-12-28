import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
});

export const getHealth = () => api.get("/health").then((r) => r.data);
export const getDashboardSummary = () => api.get("/analytics/dashboard").then((r) => r.data);
export const getFullStatistics = (params = {}) => api.get("/analytics/statistics", { params }).then((r) => r.data);
export const getPrizeWiseAnalysis = (params = {}) => api.get("/analytics/prize-wise", { params }).then((r) => r.data);

export const getResults = (params = {}) => api.get("/results", { params }).then((r) => r.data);
export const getDraws = (params = {}) => api.get("/draws", { params }).then((r) => r.data);
export const getDrawDetail = (drawId) => api.get(`/draws/${drawId}`).then((r) => r.data);
export const deleteDraw = (drawId) => api.delete(`/draws/${drawId}`).then((r) => r.data);

export const getExportUrl = (format, params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return `${BASE_URL}/export/${format}${qs ? `?${qs}` : ""}`;
};

export const generateCandidates = (payload) => api.post("/generator/candidates", payload).then((r) => r.data);
export const runBacktest = (payload) => api.post("/backtest/run", payload).then((r) => r.data);

export const getImportLogs = () => api.get("/imports/logs").then((r) => r.data);
export const submitManualImport = (payload, mode = "commit") =>
  api.post(`/imports/manual?mode=${mode}`, payload).then((r) => r.data);

export const uploadImportFile = (file, mode = "preview", lotteryName = "") => {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("mode", mode);
  if (lotteryName) fd.append("lottery_name", lotteryName);
  return api.post("/imports/file", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  }).then((r) => r.data);
};

export const discoverOfficialPdfs = (baseUrl) =>
  api.post("/imports/official/discover", { base_url: baseUrl }).then((r) => r.data);

export const fetchOfficialPdf = (pdfUrl, commit = false) =>
  api.post("/imports/official/fetch", { pdf_url: pdfUrl, commit }).then((r) => r.data);

export const getSettings = () => api.get("/settings").then((r) => r.data);
export const updateSettings = (payload) => api.put("/settings", payload).then((r) => r.data);

export const LOTTERY_SCHEMES = [
  "Sthree Sakthi",
  "Bhagyathara",
  "Samrudhi",
  "Karunya",
  "Suvarna Keralam",
  "Karunya Plus",
  "Dhanalekshmi",
  "Special Bumper",
];

export const PRIZE_CATEGORIES = [
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "consolation",
];

export default api;
