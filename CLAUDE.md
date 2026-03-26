# Website-to-Wealth Auditor — Resumption Guide

> **For Claude:** When this project is opened, read this file first.
> You are resuming the "Website-to-Wealth" GTM revenue auditor.
> The system is currently **dormant** (API keys are placeholders).
> Follow the activation steps below before attempting to run anything.

---

## Project Architecture

```
website-to-wealth-auditor/
├── backend/
│   ├── auditor.py      ← Playwright headless crawler
│   ├── brain.py        ← Claude AI revenue-leak analysis
│   ├── main.py         ← FastAPI (endpoints: /audit, /generate-report, /health)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx     ← Dark-mode React dashboard (score ring, revenue ticker)
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json    ← React 18 + Vite 5 + Tailwind 3
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
├── .env.placeholder    ← Copy → .env and fill keys
├── .env                ← (git-ignored) actual secrets live here
└── CLAUDE.md           ← This file
```

---

## Step 1 — Activate API Keys

```bash
cp .env.placeholder .env
```

Open `.env` and replace the placeholders:

| Variable | Where to get it |
|---|---|
| `ANTHROPIC_API_KEY` | https://console.anthropic.com → API Keys |
| `BRAVE_API_KEY` | https://brave.com/search/api/ (optional) |

---

## Step 2 — Install Backend Dependencies

```bash
cd backend
python -m venv .venv
# macOS/Linux:
source .venv/bin/activate
# Windows:
.venv\Scripts\activate

pip install -r requirements.txt
playwright install chromium
```

---

## Step 3 — Install Frontend Dependencies

```bash
cd frontend
npm install
```

---

## Step 4 — Launch the System

Open **two terminals**:

**Terminal 1 — Backend:**
```bash
cd backend
source .venv/bin/activate   # or .venv\Scripts\activate on Windows
python main.py
# → API running at http://localhost:8000
# → Docs at       http://localhost:8000/docs
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# → UI running at http://localhost:5173
```

---

## How It Works

1. User enters a URL in the frontend and clicks **Find Leaks**
2. Frontend `POST /audit` → FastAPI backend
3. `auditor.py` launches headless Chromium, crawls the page, extracts:
   - Page load time (ms)
   - Meta Pixel / Google Tag / LinkedIn Insight presence
   - CTA button count, text, and above-fold position
   - Accessibility score (0–100) + mobile responsiveness score
4. `brain.py` sends the raw data to **Claude claude-sonnet-4-6** with a custom
   Revenue Leak Formula prompt
5. Claude returns a structured JSON scorecard with:
   - Revenue health score (0–100)
   - Monthly/annual revenue leak estimate
   - Per-category breakdown (Pixel Gaps, CTA Friction, Performance, Mobile)
   - Quick wins sorted by ROI
6. Frontend animates the score ring and revenue ticker on load

---

## API Reference

| Endpoint | Method | Body | Returns |
|---|---|---|---|
| `/audit` | POST | `{ url, include_report? }` | Full audit + AI analysis |
| `/generate-report` | POST | `{ analysis }` | Executive text report |
| `/health` | GET | — | System status + AI configured flag |

---

## Extending the System

- **Add more tracking pixels** → edit `auditor.py` in `audit_url()`
- **Change the revenue formula** → edit `_REVENUE_PROMPT` in `brain.py`
- **Add a new breakdown card** → add a `<LeakCard>` in `App.jsx` and update the prompt
- **Connect Brave Search** → use `BRAVE_API_KEY` to fetch competitor benchmarks
  and inject them into the AI prompt for richer competitive context

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `ANTHROPIC_API_KEY not configured` | Ensure `.env` exists with a real key |
| `playwright._impl._errors.Error` | Run `playwright install chromium` |
| CORS errors in browser | Confirm backend is on port 8000; check `FRONTEND_URL` in `.env` |
| Frontend blank / Tailwind missing | Run `npm install` inside `frontend/` |
