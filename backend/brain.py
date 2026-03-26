"""
Website-to-Wealth Brain - AI Revenue Leak Calculator
Sends crawl data to Claude and returns structured financial analysis.
"""

import json
import os

import anthropic
from dotenv import load_dotenv

load_dotenv()

# ── Prompt template ──────────────────────────────────────────────────────────

_REVENUE_PROMPT = """\
You are a GTM Revenue Intelligence Analyst. Analyze the raw website audit data \
below and apply the Revenue Leak Formula to estimate monthly revenue loss.

## Revenue Leak Formula

Base assumptions (SMB industry average):
  - Monthly visitors : 10,000
  - Base conversion rate : 2.5 %
  - Average order value (AOV) : $150

Penalty deductions (from conversion rate):
  1. Tracking pixel gap  : −0.3 % per missing pixel  (max −0.9 %)
  2. CTA friction
       • No CTA above the fold : −0.4 %
       • CTA count < 3         : −0.2 %
       • CTA count > 15        : −0.2 %  (choice paralysis)
  3. Load time
       • > 3 s : −0.3 %  |  > 5 s : −0.7 %  |  > 8 s : −1.2 %
  4. Mobile / accessibility
       • Score < 70 : −0.3 %  |  Score < 50 : −0.6 %
  5. Missing SSL : −0.5 %
  6. SEO issues  : −0.1 % each (missing H1, missing meta description)

Final maths:
  adjusted_rate        = max(0.5%, base_rate − Σ penalties)
  revenue_with_issues  = 10000 × adjusted_rate × 150
  revenue_optimised    = 10000 × 2.5% × 150          = $37,500
  monthly_revenue_leak = revenue_optimised − revenue_with_issues
  annual_revenue_leak  = monthly_revenue_leak × 12
  revenue_scorecard    = round((adjusted_rate / 2.5%) × 100), clamped 0-100

## Audit Data
{audit_data}

## Required Output
Respond with ONLY valid JSON (no markdown fences, no extra text):
{{
  "revenue_scorecard": <integer 0-100>,
  "monthly_revenue_leak": <number>,
  "annual_revenue_leak": <number>,
  "adjusted_conversion_rate": <decimal e.g. 0.018>,
  "leak_breakdown": {{
    "pixel_gaps": {{
      "score_impact": <0-25>,
      "monthly_loss": <number>,
      "missing_pixels": [<strings>],
      "recommendation": "<string>"
    }},
    "cta_friction": {{
      "score_impact": <0-25>,
      "monthly_loss": <number>,
      "issues": [<strings>],
      "recommendation": "<string>"
    }},
    "performance": {{
      "score_impact": <0-20>,
      "monthly_loss": <number>,
      "load_time_ms": <number>,
      "recommendation": "<string>"
    }},
    "mobile_accessibility": {{
      "score_impact": <0-20>,
      "monthly_loss": <number>,
      "accessibility_score": <number>,
      "mobile_score": <number>,
      "recommendation": "<string>"
    }},
    "seo_trust": {{
      "score_impact": <0-10>,
      "monthly_loss": <number>,
      "issues": [<strings>],
      "recommendation": "<string>"
    }}
  }},
  "top_priorities": ["<string>", "<string>", "<string>"],
  "competitive_insight": "<string>",
  "quick_wins": [
    {{
      "action": "<string>",
      "estimated_recovery": "<e.g. $420>",
      "effort": "<Low|Medium|High>",
      "time_to_implement": "<e.g. 30 minutes>"
    }}
  ]
}}
"""

_REPORT_PROMPT = """\
You are a senior GTM consultant writing a concise executive brief.
Based on the website revenue audit below, write exactly 3 short paragraphs:
  1. Overall assessment with score context and what it means for the business.
  2. Top 3 revenue leak sources with their specific dollar impact.
  3. Immediate action plan – 3 concrete steps with expected monthly ROI.

Use precise dollar figures from the data. Be direct, specific, and action-oriented.

Audit analysis:
{analysis}
"""


class RevenueBrain:
    """AI-powered revenue leak calculator using Claude."""

    MODEL = "claude-sonnet-4-6"

    def __init__(self):
        api_key = os.getenv("ANTHROPIC_API_KEY", "")
        if not api_key or api_key == "PLACEHOLDER_KEY":
            raise ValueError(
                "ANTHROPIC_API_KEY is not configured. "
                "Copy .env.placeholder → .env and add your key from "
                "https://console.anthropic.com"
            )
        self.client = anthropic.Anthropic(api_key=api_key)

    # ── Public methods ───────────────────────────────────────────────────────

    def analyze_revenue_leak(self, audit_data: dict) -> dict:
        """
        Send raw audit data to Claude and return structured revenue analysis.

        Args:
            audit_data: Output from auditor.audit_website()

        Returns:
            dict: Revenue scorecard, leak breakdown, priorities, quick wins.
        """
        prompt = _REVENUE_PROMPT.format(audit_data=json.dumps(audit_data, indent=2))

        message = self.client.messages.create(
            model=self.MODEL,
            max_tokens=2048,
            messages=[{"role": "user", "content": prompt}],
        )

        raw = message.content[0].text.strip()
        # Strip accidental markdown fences
        if raw.startswith("```"):
            raw = "\n".join(raw.split("\n")[1:-1])

        analysis: dict = json.loads(raw)

        # Attach convenience metadata
        analysis["audit_metadata"] = {
            "url":         audit_data.get("url", ""),
            "page_title":  audit_data.get("page_metadata", {}).get("title", ""),
            "has_ssl":     audit_data.get("page_metadata", {}).get("has_ssl", False),
            "load_time_ms": audit_data.get("page_load_time_ms", 0),
        }
        return analysis

    def generate_report(self, analysis: dict) -> str:
        """
        Generate a plain-text executive brief from existing analysis data.

        Args:
            analysis: Output from analyze_revenue_leak()

        Returns:
            str: Three-paragraph executive summary.
        """
        prompt = _REPORT_PROMPT.format(analysis=json.dumps(analysis, indent=2))

        message = self.client.messages.create(
            model=self.MODEL,
            max_tokens=800,
            messages=[{"role": "user", "content": prompt}],
        )
        return message.content[0].text.strip()
