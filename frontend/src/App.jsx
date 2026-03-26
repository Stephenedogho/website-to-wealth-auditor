import { useState, useEffect, useRef } from 'react'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// ── Animated counter hook ────────────────────────────────────────────────────
function useAnimatedCounter(target, duration = 1800) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!target) return
    const start = Date.now()
    const tick = () => {
      const p = Math.min((Date.now() - start) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3) // ease-out cubic
      setValue(Math.round(target * eased))
      if (p < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [target, duration])
  return value
}

// ── Score ring ───────────────────────────────────────────────────────────────
function ScoreRing({ score }) {
  const animated = useAnimatedCounter(score, 2200)
  const r = 54
  const circ = 2 * Math.PI * r
  const offset = circ - (animated / 100) * circ

  const color =
    animated >= 70 ? '#10b981' : animated >= 40 ? '#f59e0b' : '#ef4444'
  const label =
    animated >= 70 ? 'Healthy' : animated >= 40 ? 'Needs Work' : 'Critical'

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-40 h-40">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r={r} fill="none" stroke="#1f2937" strokeWidth="9" />
          <circle
            cx="60" cy="60" r={r}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.04s linear', filter: `drop-shadow(0 0 6px ${color})` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-black text-white tabular-nums">{animated}</span>
          <span className="text-[10px] text-gray-500 uppercase tracking-widest">/ 100</span>
        </div>
      </div>
      <span
        className="text-xs font-semibold px-3 py-1 rounded-full"
        style={{ color, background: `${color}22`, border: `1px solid ${color}44` }}
      >
        {label}
      </span>
    </div>
  )
}

// ── Revenue ticker ───────────────────────────────────────────────────────────
function RevenueTicker({ amount }) {
  const animated = useAnimatedCounter(amount, 2000)
  return (
    <div className="text-center">
      <p className="text-[11px] text-gray-500 uppercase tracking-widest mb-2">
        Potential Monthly Loss
      </p>
      <div className="font-black tabular-nums" style={{ fontSize: '2.6rem', lineHeight: 1 }}>
        <span className="text-red-400">-$</span>
        <span className="text-white">{animated.toLocaleString()}</span>
        <span className="text-gray-500 text-lg ml-1">/mo</span>
      </div>
    </div>
  )
}

// ── Tracking badge ───────────────────────────────────────────────────────────
function Pill({ active, label }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
        active
          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
          : 'bg-red-500/15 text-red-400 border-red-500/30'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-emerald-400' : 'bg-red-400'}`} />
      {label}
    </span>
  )
}

// ── Leak card ────────────────────────────────────────────────────────────────
function LeakCard({ icon, title, scoreImpact, monthlyLoss, items = [], recommendation, accentColor }) {
  return (
    <div className="bg-gray-900/70 border border-gray-800 rounded-2xl p-5 hover:border-gray-700 transition-colors group">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{icon}</span>
          <h3 className="text-sm font-bold text-white">{title}</h3>
        </div>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${accentColor} bg-current/10`}
              style={{ opacity: scoreImpact > 0 ? 1 : 0.4 }}>
          −{scoreImpact} pts
        </span>
      </div>

      <p className="text-2xl font-black text-red-400 mb-3 tabular-nums">
        ${(monthlyLoss || 0).toLocaleString()}<span className="text-sm text-gray-500 font-normal ml-1">/mo</span>
      </p>

      <ul className="space-y-1 mb-4">
        {items.length === 0 && (
          <li className="text-xs text-emerald-400 flex items-center gap-2">
            <span>✓</span> No issues detected
          </li>
        )}
        {items.map((item, i) => (
          <li key={i} className="text-xs text-gray-400 flex items-start gap-2">
            <span className="text-red-400 mt-0.5 flex-shrink-0">✗</span>
            {item}
          </li>
        ))}
      </ul>

      {recommendation && (
        <div className="bg-gray-800/60 rounded-xl p-3 border-l-2 border-cyan-500">
          <p className="text-[11px] text-gray-300">
            <span className="text-cyan-400 font-semibold">Fix → </span>
            {recommendation}
          </p>
        </div>
      )}
    </div>
  )
}

// ── Scan animation ───────────────────────────────────────────────────────────
function ScanAnimation() {
  const steps = ['Crawling page', 'Detecting pixels', 'Scoring CTAs', 'AI analysis']
  return (
    <div className="flex flex-col items-center gap-6 py-16">
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 rounded-full border-2 border-cyan-500/40 animate-ping" />
        <div className="absolute inset-2 rounded-full border-2 border-cyan-500/60 animate-ping" style={{ animationDelay: '0.3s' }} />
        <div className="w-20 h-20 rounded-full border-2 border-cyan-500 flex items-center justify-center">
          <svg className="w-8 h-8 text-cyan-400 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
            <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      </div>
      <div className="text-center">
        <p className="text-cyan-400 font-semibold text-lg">Deep scanning website…</p>
        <p className="text-gray-600 text-sm mt-1">This takes 15–30 seconds</p>
      </div>
      <div className="flex gap-2 flex-wrap justify-center">
        {steps.map((s, i) => (
          <span
            key={i}
            className="text-xs text-gray-500 bg-gray-800/80 px-3 py-1.5 rounded-full border border-gray-700 animate-pulse"
            style={{ animationDelay: `${i * 0.4}s` }}
          >
            {s}
          </span>
        ))}
      </div>
    </div>
  )
}

// ── Main app ─────────────────────────────────────────────────────────────────
export default function App() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)
  const inputRef = useRef(null)

  const runAudit = async () => {
    const target = url.trim()
    if (!target) { setError('Please enter a URL'); return }

    setLoading(true)
    setError(null)
    setData(null)

    try {
      const res = await fetch(`${API_BASE}/audit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: target, include_report: false }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Server error ${res.status}`)
      }
      setData(await res.json())
    } catch (e) {
      setError(e.message || 'Could not connect to the audit service. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  const analysis  = data?.analysis
  const raw       = data?.raw_audit
  const breakdown = analysis?.leak_breakdown

  return (
    <div className="min-h-screen bg-[#070712] text-white">
      {/* Subtle grid overlay */}
      <div className="pointer-events-none fixed inset-0"
           style={{
             backgroundImage: 'linear-gradient(rgba(255,255,255,.02) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.02) 1px,transparent 1px)',
             backgroundSize: '60px 60px',
           }} />

      <div className="relative max-w-5xl mx-auto px-4 py-14">

        {/* ── Header ── */}
        <header className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-gray-900/80 border border-gray-800 rounded-full px-4 py-1.5 text-[11px] text-gray-400 mb-5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Revenue Intelligence Engine · v1.0
          </div>
          <h1 className="text-5xl md:text-6xl font-black leading-tight mb-2"
              style={{ background: 'linear-gradient(135deg,#fff 40%,#6b7280)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Website-to-Wealth
          </h1>
          <h2 className="text-2xl font-bold mb-4"
              style={{ background: 'linear-gradient(90deg,#10b981,#06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Revenue Leak Auditor
          </h2>
          <p className="text-gray-500 max-w-lg mx-auto text-sm leading-relaxed">
            Uncover hidden revenue losses from tracking blind spots, CTA friction,
            and performance bottlenecks — in under 30 seconds.
          </p>
        </header>

        {/* ── URL input ── */}
        <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-2 flex gap-2 mb-8 shadow-2xl shadow-black/60 backdrop-blur-sm">
          <div className="flex-1 flex items-center gap-3 bg-gray-950/60 rounded-xl px-4">
            <svg className="w-5 h-5 text-gray-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              value={url}
              onChange={e => setUrl(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && runAudit()}
              placeholder="https://yourwebsite.com"
              className="flex-1 bg-transparent py-4 text-white placeholder-gray-600 outline-none text-base"
            />
          </div>
          <button
            onClick={runAudit}
            disabled={loading}
            className="px-7 py-4 rounded-xl font-bold text-sm uppercase tracking-wider text-black transition-all
                       bg-gradient-to-r from-emerald-400 to-cyan-400
                       hover:from-emerald-300 hover:to-cyan-300
                       hover:scale-[1.02] active:scale-[0.98]
                       disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
                       shadow-lg shadow-emerald-500/20"
          >
            {loading ? 'Scanning…' : '⚡ Find Leaks'}
          </button>
        </div>

        {/* ── Error ── */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/25 rounded-xl p-4 mb-6 flex items-start gap-3">
            <span className="text-red-400 text-lg flex-shrink-0">⚠</span>
            <div>
              <p className="text-red-400 font-semibold text-sm">Audit Failed</p>
              <p className="text-red-300/70 text-xs mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* ── Loading ── */}
        {loading && <ScanAnimation />}

        {/* ── Results ── */}
        {data && analysis && (
          <div className="space-y-6" style={{ animation: 'fadeUp .5s ease both' }}>

            {/* Row 1 – Scorecard · Revenue Ticker · Tracking */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

              {/* Score */}
              <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6 flex flex-col items-center justify-center gap-2">
                <p className="text-[11px] text-gray-500 uppercase tracking-widest mb-2">Revenue Health</p>
                <ScoreRing score={analysis.revenue_scorecard ?? 0} />
              </div>

              {/* Revenue ticker */}
              <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6 flex flex-col items-center justify-center gap-4">
                <RevenueTicker amount={analysis.monthly_revenue_leak ?? 0} />
                <div className="w-full pt-3 border-t border-gray-800 text-center">
                  <p className="text-[11px] text-gray-600 mb-1">Annual Exposure</p>
                  <p className="text-xl font-black text-red-300 tabular-nums">
                    ${(analysis.annual_revenue_leak ?? 0).toLocaleString()}
                  </p>
                </div>
                <p className="text-[10px] text-gray-700">Based on ~10K monthly visitors · AOV $150</p>
              </div>

              {/* Tracking status */}
              <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6">
                <p className="text-[11px] text-gray-500 uppercase tracking-widest mb-4">Tracking Coverage</p>
                <div className="space-y-3">
                  {[
                    { label: 'Meta Pixel',       active: raw?.tracking?.meta_pixel },
                    { label: 'Google Tag',        active: raw?.tracking?.google_tag },
                    { label: 'LinkedIn Insight',  active: raw?.tracking?.linkedin_insight },
                    { label: 'SSL / HTTPS',       active: raw?.page_metadata?.has_ssl },
                  ].map(({ label, active }) => (
                    <div key={label} className="flex items-center justify-between">
                      <span className="text-sm text-gray-400">{label}</span>
                      <Pill active={active} label={active ? 'Active' : 'Missing'} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Row 2 – Leak breakdown */}
            <div>
              <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                <span className="w-1 h-5 rounded-full bg-gradient-to-b from-emerald-400 to-cyan-400" />
                Revenue Leak Breakdown
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <LeakCard
                  icon="📡" title="Pixel Gaps"
                  scoreImpact={breakdown?.pixel_gaps?.score_impact ?? 0}
                  monthlyLoss={breakdown?.pixel_gaps?.monthly_loss ?? 0}
                  items={breakdown?.pixel_gaps?.missing_pixels ?? []}
                  recommendation={breakdown?.pixel_gaps?.recommendation}
                  accentColor="text-orange-400"
                />
                <LeakCard
                  icon="🖱️" title="CTA Friction"
                  scoreImpact={breakdown?.cta_friction?.score_impact ?? 0}
                  monthlyLoss={breakdown?.cta_friction?.monthly_loss ?? 0}
                  items={breakdown?.cta_friction?.issues ?? []}
                  recommendation={breakdown?.cta_friction?.recommendation}
                  accentColor="text-purple-400"
                />
                <LeakCard
                  icon="⚡" title="Performance"
                  scoreImpact={breakdown?.performance?.score_impact ?? 0}
                  monthlyLoss={breakdown?.performance?.monthly_loss ?? 0}
                  items={raw?.page_load_time_ms ? [`Load time: ${raw.page_load_time_ms.toLocaleString()} ms`] : []}
                  recommendation={breakdown?.performance?.recommendation}
                  accentColor="text-yellow-400"
                />
                <LeakCard
                  icon="📱" title="Mobile & Accessibility"
                  scoreImpact={breakdown?.mobile_accessibility?.score_impact ?? 0}
                  monthlyLoss={breakdown?.mobile_accessibility?.monthly_loss ?? 0}
                  items={[
                    `Accessibility score: ${raw?.accessibility?.score ?? 0} / 100`,
                    `Mobile score: ${raw?.accessibility?.mobile_score ?? 0} / 100`,
                  ]}
                  recommendation={breakdown?.mobile_accessibility?.recommendation}
                  accentColor="text-blue-400"
                />
              </div>
            </div>

            {/* Row 3 – Quick wins */}
            {analysis.quick_wins?.length > 0 && (
              <div>
                <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                  <span className="w-1 h-5 rounded-full bg-gradient-to-b from-emerald-400 to-cyan-400" />
                  Quick Win Opportunities
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {analysis.quick_wins.map((win, i) => (
                    <div key={i}
                         className="bg-gray-900/60 border border-emerald-500/20 rounded-xl p-4 hover:border-emerald-500/40 transition-colors">
                      <div className="flex items-start justify-between mb-2 gap-2">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full flex-shrink-0 ${
                          win.effort === 'Low'    ? 'bg-emerald-500/20 text-emerald-400' :
                          win.effort === 'Medium' ? 'bg-amber-500/20   text-amber-400'   :
                                                   'bg-red-500/20    text-red-400'
                        }`}>
                          {win.effort} effort
                        </span>
                        <span className="text-emerald-400 font-bold text-sm tabular-nums">
                          +{win.estimated_recovery}/mo
                        </span>
                      </div>
                      <p className="text-sm text-gray-300 mb-1">{win.action}</p>
                      <p className="text-[11px] text-gray-600">{win.time_to_implement}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Row 4 – Top priorities */}
            {analysis.top_priorities?.length > 0 && (
              <div className="rounded-2xl p-6 border"
                   style={{ background: 'linear-gradient(135deg,rgba(16,185,129,.08),rgba(6,182,212,.08))', borderColor: 'rgba(16,185,129,.2)' }}>
                <h2 className="text-base font-bold text-white mb-4">🎯 Top Priorities</h2>
                <div className="space-y-3">
                  {analysis.top_priorities.map((p, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs flex items-center justify-center font-bold mt-0.5">
                        {i + 1}
                      </span>
                      <p className="text-sm text-gray-300">{p}</p>
                    </div>
                  ))}
                </div>
                {analysis.competitive_insight && (
                  <div className="mt-5 pt-4 border-t border-emerald-500/20">
                    <p className="text-[11px] text-gray-500 uppercase tracking-wider mb-1">Competitive Context</p>
                    <p className="text-sm text-gray-400">{analysis.competitive_insight}</p>
                  </div>
                )}
              </div>
            )}

            {/* Row 5 – Detected CTAs */}
            {raw?.cta_buttons?.texts?.length > 0 && (
              <div className="bg-gray-900/40 border border-gray-800 rounded-xl p-5">
                <p className="text-[11px] text-gray-500 uppercase tracking-widest mb-3">
                  Detected CTAs &nbsp;·&nbsp; {raw.cta_buttons.count} total
                  &nbsp;·&nbsp; {raw.cta_buttons.above_fold_count} above fold
                </p>
                <div className="flex flex-wrap gap-2">
                  {raw.cta_buttons.texts.map((t, i) => (
                    <span key={i} className="bg-gray-800 text-gray-300 text-xs px-3 py-1.5 rounded-full border border-gray-700">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}

        {/* ── Footer ── */}
        <footer className="mt-20 text-center text-gray-800 text-xs">
          Website-to-Wealth Auditor v1.0 &nbsp;·&nbsp; Powered by Claude Sonnet &amp; Playwright
        </footer>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}
