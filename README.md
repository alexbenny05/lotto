# KERALA LOTTO INTELLIGENCE

**Historical Lottery Analytics & Statistical Insights.**

A full-stack statistical intelligence platform that collects, stores, analyzes, and visualizes historical Kerala State Lottery results, explores numerical patterns, and generates statistically ranked four-digit candidate combinations with chronological walk-forward backtesting.

> **Scientific Honesty Notice:** Statistical ranking scores reflect historical frequency alignment only and are **not** winning probabilities. Fair lottery draws are independent random events; historical patterns cannot predict future outcomes.

---

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS, React Router, Axios, Plotly.js, Lucide React
- **Backend:** Python Flask, REST API, Pandas, NumPy, SciPy, pdfplumber, pypdf, openpyxl, BeautifulSoup4
- **Database:** MongoDB (PyMongo) with automatic `mongomock` fallback for local zero-config testing
- **Deployment:** Frontend compatible with **Vercel**, Backend compatible with **Render**

---

## Project Structure

```text
kerala-lotto-intelligence/
├── backend/
│   ├── app.py
│   ├── config.py
│   ├── db.py
│   ├── requirements.txt
│   ├── Procfile
│   ├── render.yaml
│   ├── routes/
│   ├── services/
│   └── tests/
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── vercel.json
│   └── src/
├── docs/
│   └── ARCHITECTURE.md
├── .env.example
└── README.md
```

---

## Local Setup

### 1. Environment Variables
Copy `.env.example` to `.env` in `backend/` (or set in your shell):
- `MONGO_URI` — MongoDB connection string (e.g. `mongodb://localhost:27017/kerala_lotto_intelligence` or MongoDB Atlas SRV URI)
- `MONGO_DB_NAME` — Database name (default `kerala_lotto_intelligence`)
- `USE_MONGOMOCK_FALLBACK` — `true` for local in-memory fallback when MongoDB is not running; set `false` in production
- `CORS_ORIGINS` — Comma-separated allowed frontend origins
- `VITE_API_BASE_URL` — Backend API base URL for Vercel builds (e.g. `https://your-api.onrender.com/api`)

### 2. Backend
```bash
cd backend
pip install -r requirements.txt
python app.py
```
Run backend tests:
```bash
cd backend
pytest -v
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## Deployment

### Backend on Render
1. Connect your repository to Render as a Web Service with root directory `backend`.
2. Build command: `pip install -r requirements.txt`
3. Start command: `gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --timeout 120`
4. Set `MONGO_URI`, `MONGO_DB_NAME`, `USE_MONGOMOCK_FALLBACK=false`, and `CORS_ORIGINS` in Render Environment Variables.

### Frontend on Vercel
1. Import the project in Vercel with root directory `frontend`.
2. Framework preset: **Vite** (`npm run build`, output `dist`).
3. Set `VITE_API_BASE_URL` to your Render backend `/api` URL.
4. `vercel.json` handles SPA client-side routing rewrites automatically.
