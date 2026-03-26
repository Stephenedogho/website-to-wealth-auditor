"""
Website-to-Wealth Auditor - Web Crawler Module
Uses Playwright to headless-crawl URLs and extract GTM/conversion signals.
"""

import time
from playwright.async_api import async_playwright, Page


class WebsiteAuditor:
    """Headless browser auditor using Playwright."""

    async def audit_url(self, url: str) -> dict:
        """
        Crawl a URL and extract GTM/conversion signals.

        Returns:
            dict: Raw audit data including load time, tracking pixels,
                  CTA buttons, and accessibility/mobile score.
        """
        results = {
            "url": url,
            "page_load_time_ms": 0,
            "tracking": {
                "meta_pixel": False,
                "google_tag": False,
                "linkedin_insight": False,
            },
            "cta_buttons": {
                "count": 0,
                "texts": [],
                "above_fold_count": 0,
            },
            "accessibility": {
                "score": 0,
                "mobile_score": 0,
            },
            "page_metadata": {
                "title": "",
                "has_ssl": False,
                "meta_description": "",
                "h1_count": 0,
                "image_alt_missing": 0,
            },
            "errors": [],
        }

        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            try:
                # ── Desktop context ──────────────────────────────────────────
                context = await browser.new_context(
                    viewport={"width": 1440, "height": 900},
                    user_agent=(
                        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                        "AppleWebKit/537.36 (KHTML, like Gecko) "
                        "Chrome/120.0.0.0 Safari/537.36"
                    ),
                )
                page = await context.new_page()

                # Collect all outbound request URLs for pixel detection
                tracking_urls: list[str] = []
                page.on("request", lambda req: tracking_urls.append(req.url))

                # Measure page load time
                start_time = time.time()
                try:
                    await page.goto(url, wait_until="networkidle", timeout=30_000)
                except Exception:
                    try:
                        await page.goto(url, wait_until="domcontentloaded", timeout=15_000)
                    except Exception as e:
                        results["errors"].append(f"Page load error: {e}")
                        return results
                results["page_load_time_ms"] = round((time.time() - start_time) * 1000, 2)

                # SSL
                results["page_metadata"]["has_ssl"] = url.startswith("https://")

                # ── Tracking pixel detection ─────────────────────────────────
                for req_url in tracking_urls:
                    rl = req_url.lower()
                    if "facebook.com/tr" in rl or "connect.facebook.net" in rl:
                        results["tracking"]["meta_pixel"] = True
                    if (
                        "googletagmanager.com" in rl
                        or "google-analytics.com" in rl
                        or "gtag/js" in rl
                    ):
                        results["tracking"]["google_tag"] = True
                    if "snap.licdn.com" in rl or "linkedin.com/px" in rl:
                        results["tracking"]["linkedin_insight"] = True

                # Supplement with inline script scanning
                scripts_content: str = await page.evaluate(
                    """() => Array.from(document.querySelectorAll('script'))
                         .map(s => s.innerHTML + (s.src || ''))
                         .join('\\n')"""
                )
                if "fbq(" in scripts_content or "fbevents.js" in scripts_content:
                    results["tracking"]["meta_pixel"] = True
                if (
                    "gtag(" in scripts_content
                    or "GoogleAnalyticsObject" in scripts_content
                ):
                    results["tracking"]["google_tag"] = True
                if (
                    "_linkedin_partner_id" in scripts_content
                    or "snap.licdn" in scripts_content
                ):
                    results["tracking"]["linkedin_insight"] = True

                # ── Page metadata ────────────────────────────────────────────
                results["page_metadata"]["title"] = await page.title()
                results["page_metadata"]["meta_description"] = await page.evaluate(
                    """() => {
                        const m = document.querySelector('meta[name="description"]');
                        return m ? m.getAttribute('content') : '';
                    }"""
                ) or ""
                results["page_metadata"]["h1_count"] = await page.evaluate(
                    "() => document.querySelectorAll('h1').length"
                )
                results["page_metadata"]["image_alt_missing"] = await page.evaluate(
                    "() => document.querySelectorAll('img:not([alt]), img[alt=\"\"]').length"
                )

                # ── CTA detection ────────────────────────────────────────────
                cta_keywords = [
                    "buy", "shop", "get", "start", "try", "sign up", "register",
                    "subscribe", "download", "book", "schedule", "contact",
                    "learn more", "free", "demo", "order", "purchase", "join",
                    "claim", "discover", "watch", "request", "apply", "explore",
                ]
                cta_data: list[dict] = await page.evaluate(
                    """(keywords) => {
                        const vh = window.innerHeight;
                        const results = [];
                        const els = document.querySelectorAll(
                            'button, a[href], input[type="submit"], input[type="button"], [role="button"]'
                        );
                        els.forEach(el => {
                            const raw = (
                                el.textContent || el.value ||
                                el.getAttribute('aria-label') || ''
                            ).trim();
                            const text = raw.toLowerCase();
                            const rect = el.getBoundingClientRect();
                            const isCTA =
                                keywords.some(kw => text.includes(kw)) ||
                                el.tagName === 'BUTTON' ||
                                el.getAttribute('type') === 'submit' ||
                                (el.tagName === 'A' &&
                                 el.className.toLowerCase().includes('btn'));
                            if (isCTA && raw.length > 0 && raw.length < 100) {
                                results.push({
                                    text: raw.substring(0, 80),
                                    above_fold: rect.top >= 0 && rect.top < vh,
                                });
                            }
                        });
                        return results;
                    }""",
                    cta_keywords,
                )
                results["cta_buttons"]["count"] = len(cta_data)
                results["cta_buttons"]["texts"] = [b["text"] for b in cta_data[:10]]
                results["cta_buttons"]["above_fold_count"] = sum(
                    1 for b in cta_data if b.get("above_fold")
                )

                # ── Accessibility score ──────────────────────────────────────
                results["accessibility"]["score"] = await self._accessibility_score(page)
                await context.close()

                # ── Mobile context ───────────────────────────────────────────
                mobile_ctx = await browser.new_context(
                    viewport={"width": 390, "height": 844},
                    user_agent=(
                        "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) "
                        "AppleWebKit/605.1.15"
                    ),
                    is_mobile=True,
                    has_touch=True,
                )
                mobile_page = await mobile_ctx.new_page()
                try:
                    await mobile_page.goto(url, wait_until="domcontentloaded", timeout=20_000)
                    results["accessibility"]["mobile_score"] = await self._mobile_score(
                        mobile_page
                    )
                except Exception as e:
                    results["accessibility"]["mobile_score"] = 50
                    results["errors"].append(f"Mobile check warning: {e}")
                finally:
                    await mobile_ctx.close()

            except Exception as e:
                results["errors"].append(f"Audit error: {e}")
            finally:
                await browser.close()

        return results

    # ── Private helpers ──────────────────────────────────────────────────────

    async def _accessibility_score(self, page: Page) -> int:
        """Return a 0-100 accessibility score based on common best practices."""
        try:
            checks: dict = await page.evaluate(
                """() => ({
                    hasLangAttr:      document.documentElement.hasAttribute('lang'),
                    hasTitle:         document.title.length > 0,
                    hasH1:            document.querySelectorAll('h1').length > 0,
                    imgsNoAlt:        document.querySelectorAll('img:not([alt])').length,
                    formsNoLabel:     document.querySelectorAll(
                                          'input:not([aria-label]):not([id])'
                                      ).length,
                    hasSkipLink:      !!document.querySelector(
                                          'a[href="#main"],a[href="#content"],[class*="skip"]'
                                      ),
                    emptyButtons:     document.querySelectorAll(
                                          'button:empty,button[aria-label=""]'
                                      ).length,
                    emptyLinks:       document.querySelectorAll(
                                          'a:empty,a[aria-label=""]'
                                      ).length,
                })"""
            )
        except Exception:
            return 60

        score = 100
        if not checks["hasLangAttr"]:    score -= 10
        if not checks["hasTitle"]:       score -= 10
        if not checks["hasH1"]:          score -= 8
        score -= min(15, checks["imgsNoAlt"] * 3)
        score -= min(10, checks["formsNoLabel"] * 2)
        if not checks["hasSkipLink"]:    score -= 5
        score -= min(10, checks["emptyButtons"] * 2)
        score -= min(8,  checks["emptyLinks"] * 2)
        return max(0, min(100, score))

    async def _mobile_score(self, page: Page) -> int:
        """Return a 0-100 mobile-responsiveness score."""
        try:
            checks: dict = await page.evaluate(
                """() => ({
                    hasViewportMeta:    !!document.querySelector('meta[name="viewport"]'),
                    hasHorizontalScroll: document.documentElement.scrollWidth >
                                         window.innerWidth + 10,
                    smallText:          Array.from(document.querySelectorAll('p,span,div'))
                                            .filter(el => parseFloat(
                                                window.getComputedStyle(el).fontSize
                                            ) < 12).length,
                    tinyTargets:        Array.from(
                                            document.querySelectorAll('button,a,input')
                                        ).filter(el => {
                                            const r = el.getBoundingClientRect();
                                            return r.width > 0 &&
                                                   (r.width < 44 || r.height < 44);
                                        }).length,
                })"""
            )
        except Exception:
            return 60

        score = 100
        if not checks["hasViewportMeta"]:       score -= 30
        if checks["hasHorizontalScroll"]:       score -= 25
        score -= min(20, checks["smallText"])
        score -= min(15, checks["tinyTargets"] * 2)
        return max(0, min(100, score))


# ── Convenience wrapper ──────────────────────────────────────────────────────

async def audit_website(url: str) -> dict:
    """Audit a website and return raw signal data."""
    return await WebsiteAuditor().audit_url(url)
