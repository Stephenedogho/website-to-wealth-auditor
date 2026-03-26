"""
Website-to-Wealth Auditor - FastAPI Entry Point
Endpoints: /audit  /generate-report  /health
"""

import os

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from auditor import audit_website
from brain import RevenueBrain

load_dotenv()

# ── App ──────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="Website-to-Wealth Auditor API",
    description="GTM Revenue Leak Detection Engine",
    version="1.0.0",
)

# Allow local dev servers + configurable production origin
_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    os.getenv("FRONTEND_URL", ""),
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o for o in _ORIGINS if o],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Request / Response models ────────────────────────────────────────────────


class AuditRequest(BaseModel):
    url: str
    include_report: bool = False


class ReportRequest(BaseModel):
    analysis: dict


# ── Routes ───────────────────────────────────────────────────────────────────


@app.get("/")
async def root():
    return {
        "message": "Website-to-Wealth Auditor API v1.0",
        "status": "operational",
        "endpoints": ["/audit", "/generate-report", "/health"],
    }


@app.get("/health")
async def health_check():
    api_key = os.getenv("ANTHROPIC_API_KEY", "")
    return {
        "status": "healthy",
        "ai_configured": bool(api_key and api_key != "PLACEHOLDER_KEY"),
        "version": "1.0.0",
    }


@app.post("/audit")
async def audit_endpoint(request: AuditRequest):
    """
    Full audit pipeline:
      1. Crawl the URL with Playwright
      2. Send data to Claude for revenue leak analysis
      3. Optionally generate an executive report
    """
    url = request.url.strip()
    if not url.startswith(("http://", "https://")):
        url = "https://" + url

    # ── Step 1: crawl ────────────────────────────────────────────────────────
    try:
        raw_audit = await audit_website(url)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Crawler error: {e}")

    if raw_audit.get("errors") and not raw_audit.get("page_load_time_ms"):
        raise HTTPException(
            status_code=422,
            detail="Could not load URL: " + "; ".join(raw_audit["errors"]),
        )

    # ── Step 2: AI analysis ──────────────────────────────────────────────────
    try:
        brain = RevenueBrain()
        analysis = brain.analyze_revenue_leak(raw_audit)
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI analysis error: {e}")

    # ── Step 3: optional executive report ───────────────────────────────────
    report = None
    if request.include_report:
        try:
            report = brain.generate_report(analysis)
        except Exception:
            report = None  # Non-fatal; analysis is still returned

    return {
        "success": True,
        "url": url,
        "raw_audit": raw_audit,
        "analysis": analysis,
        "report": report,
    }


@app.post("/generate-report")
async def generate_report_endpoint(request: ReportRequest):
    """Re-generate an executive report from previously computed analysis data."""
    try:
        brain = RevenueBrain()
        report = brain.generate_report(request.analysis)
        return {"success": True, "report": report}
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Report generation error: {e}")


# ── Dev runner ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=int(os.getenv("PORT", 8000)),
        reload=True,
    )
