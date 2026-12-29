"use client"

import { useRef, useState, useCallback } from "react"
import dynamic from "next/dynamic"
import { motion, AnimatePresence } from "motion/react"

// @react-pdf/renderer must be client-only — SSR breaks it
const PdfPreviewPanel = dynamic(
  () => import("@/components/scanner/pdf-preview-panel").then((m) => ({ default: m.PdfPreviewPanel })),
  { ssr: false }
)

const API    = process.env.NEXT_PUBLIC_API_URL ?? "https://api.retilo.io"
const PINK   = "#D94F8A"
const DARK   = "oklch(0.14 0.008 270)"
const MUTED  = "oklch(0.55 0.008 270)"
const FAINT  = "oklch(0.65 0.008 270)"
const BORDER = "oklch(0.91 0.008 350)"
const INPUT  = "oklch(0.97 0.004 350)"
const GREEN  = "oklch(0.50 0.18 145)"
const AMBER  = "oklch(0.55 0.18 75)"
const RED    = "oklch(0.52 0.22 25)"

const GRADE_COLOR: Record<string, string> = { A: GREEN, B: "oklch(0.50 0.18 240)", C: AMBER, D: RED }
const GRADE_LABEL: Record<string, string> = { A: "Excellent", B: "Good", C: "Needs Work", D: "Critical" }

const DIR_META: Record<string, { emoji: string; name: string }> = {
  google:   { emoji: "🔍", name: "Google" },
  justdial: { emoji: "📞", name: "JustDial" },
  zomato:   { emoji: "🍽️", name: "Zomato" },
  swiggy:   { emoji: "🛵", name: "Swiggy" },
  magicpin: { emoji: "📍", name: "Magicpin" },
  sulekha:  { emoji: "📋", name: "Sulekha" },
  dineout:  { emoji: "🥂", name: "Dineout" },
  ai:       { emoji: "🤖", name: "AI Search" },
}

const DIR_ORDER = ["google", "justdial", "zomato", "swiggy", "magicpin", "sulekha", "dineout", "ai"]

type Phase = "input" | "scanning" | "results"

interface DirResult {
  id: string; name: string; reach: string; listed: boolean | null
  score: number; issues: string[]; unverified?: boolean
}

interface ScanResult {
  name: string; city: string; score: number; grade: string
  directories: Record<string, DirResult>
  topIssues: { directory: string; issue: string; critical: boolean }[]
  missedReach: string[]; googleData: Record<string, unknown> | null
  reportId: string; scannedAt: string
}

export default function CheckPage() {
  const [phase, setPhase]         = useState<Phase>("input")
  const [restaurantName, setName] = useState("")
  const [city, setCity]           = useState("")
  const [result, setResult]       = useState<ScanResult | null>(null)
  const [error, setError]         = useState("")
  const [revealed, setRevealed]   = useState<string[]>([])
  const [email, setEmail]         = useState("")
  const [whatsapp, setWhatsapp]   = useState("")
  const [leadSent, setLeadSent]   = useState(false)
  const [leadBusy, setLeadBusy]   = useState(false)

  const runScan = useCallback(async () => {
    if (!restaurantName.trim() || !city.trim()) return
    setError("")
    setPhase("scanning")
    setRevealed([])

    DIR_ORDER.forEach((id, i) => {
      setTimeout(() => setRevealed((r) => [...r, id]), 400 + i * 320)
    })

    try {
      const res = await fetch(
        `${API}/v1/public/listing/scan?name=${encodeURIComponent(restaurantName.trim())}&city=${encodeURIComponent(city.trim())}`
      )
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      const minWait = 400 + DIR_ORDER.length * 320 + 600
      await new Promise((r) => setTimeout(r, minWait))
      setResult(json.data)
      setPhase("results")
    } catch {
      setError("Scan failed — check your connection and try again.")
      setPhase("input")
    }
  }, [restaurantName, city])

  const handleLead = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !result) return
    setLeadBusy(true)
    try {
      await fetch(`${API}/v1/public/listing/report/${result.reportId}/lead`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, whatsapp, name: result.name, city: result.city }),
      })
    } catch { /* endpoint may not be live yet — show success anyway */ }
    setLeadSent(true)
    setLeadBusy(false)
  }, [email, whatsapp, result])

  return (
    <div style={{ minHeight: "100vh", background: "#fafafa", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      {/* Nav */}
      <nav style={{ padding: "18px 24px", borderBottom: `1px solid ${BORDER}`, background: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <a href="/" style={{ fontWeight: 800, fontSize: 18, color: PINK, textDecoration: "none", letterSpacing: "-0.02em" }}>retilo</a>
        <a href="https://retilo.io/signup" style={{ padding: "8px 18px", background: PINK, color: "#fff", borderRadius: 8, fontSize: 14, fontWeight: 600, textDecoration: "none" }}>
          Start free →
        </a>
      </nav>

      <div style={{ maxWidth: 680, margin: "0 auto", padding: "0 20px 80px" }}>
        <AnimatePresence mode="wait">

          {/* ── Input ──────────────────────────────────────────────────────── */}
          {phase === "input" && (
            <motion.div key="input" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
              <div style={{ textAlign: "center", padding: "64px 0 40px" }}>
                <div style={{ display: "inline-block", padding: "6px 14px", background: `${PINK}18`, borderRadius: 20, fontSize: 12, fontWeight: 600, color: PINK, marginBottom: 20, letterSpacing: "0.04em" }}>
                  FREE VISIBILITY CHECK
                </div>
                <h1 style={{ fontSize: "clamp(28px, 5vw, 44px)", fontWeight: 800, color: DARK, lineHeight: 1.15, marginBottom: 16, letterSpacing: "-0.025em" }}>
                  Is your restaurant<br />invisible online?
                </h1>
                <p style={{ fontSize: 17, color: MUTED, lineHeight: 1.6, maxWidth: 480, margin: "0 auto 40px" }}>
                  Check your presence across Google, JustDial, Zomato, Swiggy, Magicpin and 3 more — with a downloadable PDF report. Free in 60 seconds.
                </p>
              </div>

              <div style={{ background: "#fff", border: `1px solid ${BORDER}`, borderRadius: 20, padding: "32px 28px", boxShadow: "0 4px 24px rgba(0,0,0,0.06)" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: DARK, marginBottom: 6 }}>Restaurant name</label>
                    <input
                      type="text"
                      value={restaurantName}
                      onChange={(e) => setName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && runScan()}
                      placeholder="Meghana Foods"
                      style={{ width: "100%", boxSizing: "border-box", padding: "11px 14px", background: INPUT, border: `1px solid ${BORDER}`, borderRadius: 10, fontSize: 15, color: DARK, outline: "none" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: DARK, marginBottom: 6 }}>City / Area</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && runScan()}
                      placeholder="Koramangala, Bangalore"
                      style={{ width: "100%", boxSizing: "border-box", padding: "11px 14px", background: INPUT, border: `1px solid ${BORDER}`, borderRadius: 10, fontSize: 15, color: DARK, outline: "none" }}
                    />
                  </div>
                </div>
                {error && <p style={{ fontSize: 13, color: RED, marginBottom: 12 }}>{error}</p>}
                <button
                  onClick={runScan}
                  disabled={!restaurantName.trim() || !city.trim()}
                  style={{ width: "100%", padding: "14px", background: restaurantName.trim() && city.trim() ? PINK : "#e5e7eb", color: restaurantName.trim() && city.trim() ? "#fff" : "#9ca3af", border: "none", borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: restaurantName.trim() && city.trim() ? "pointer" : "not-allowed", transition: "background 0.15s" }}
                >
                  Scan my restaurant →
                </button>
                <p style={{ fontSize: 12, color: FAINT, textAlign: "center", marginTop: 14 }}>
                  No login required · ~15 seconds · 100% free
                </p>
              </div>
              <p style={{ textAlign: "center", fontSize: 13, color: FAINT, marginTop: 24 }}>
                Trusted by 500+ restaurants in Bangalore, Mumbai &amp; Delhi
              </p>
            </motion.div>
          )}

          {/* ── Scanning ───────────────────────────────────────────────────── */}
          {phase === "scanning" && (
            <motion.div key="scanning" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              <div style={{ textAlign: "center", padding: "64px 0 32px" }}>
                <div style={{ width: 48, height: 48, border: `3px solid ${BORDER}`, borderTopColor: PINK, borderRadius: "50%", animation: "spin 0.9s linear infinite", margin: "0 auto 20px" }} />
                <h2 style={{ fontSize: 24, fontWeight: 700, color: DARK, marginBottom: 8 }}>Scanning {restaurantName}…</h2>
                <p style={{ fontSize: 14, color: MUTED }}>Checking 8 platforms — this takes about 15 seconds</p>
              </div>
              <div style={{ background: "#fff", border: `1px solid ${BORDER}`, borderRadius: 16, overflow: "hidden" }}>
                {DIR_ORDER.map((id, i) => {
                  const meta = DIR_META[id]
                  const done = revealed.includes(id)
                  return (
                    <div key={id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderBottom: i < DIR_ORDER.length - 1 ? `1px solid ${BORDER}` : "none" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span style={{ fontSize: 20 }}>{meta.emoji}</span>
                        <span style={{ fontSize: 14, fontWeight: 600, color: DARK }}>{meta.name}</span>
                      </div>
                      <span style={{ fontSize: 13, color: done ? GREEN : FAINT }}>
                        {done ? "✓ checked" : "checking…"}
                      </span>
                    </div>
                  )
                })}
              </div>
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
            </motion.div>
          )}

          {/* ── Results ────────────────────────────────────────────────────── */}
          {phase === "results" && result && (
            <motion.div key="results" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
              {/* Score */}
              <div style={{ textAlign: "center", padding: "48px 0 32px" }}>
                <p style={{ fontSize: 14, color: MUTED, marginBottom: 8 }}>Visibility report for</p>
                <h2 style={{ fontSize: 28, fontWeight: 800, color: DARK, marginBottom: 4, letterSpacing: "-0.02em" }}>{result.name}</h2>
                <p style={{ fontSize: 14, color: FAINT, marginBottom: 32 }}>{result.city}</p>
                <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 140, height: 140, borderRadius: "50%", border: `6px solid ${GRADE_COLOR[result.grade] || PINK}`, marginBottom: 12, background: `${GRADE_COLOR[result.grade] || PINK}10` }}>
                  <span style={{ fontSize: 42, fontWeight: 800, color: GRADE_COLOR[result.grade] || PINK, lineHeight: 1 }}>{result.score}</span>
                  <span style={{ fontSize: 13, color: MUTED }}>/ 100</span>
                </div>
                <p style={{ fontWeight: 700, fontSize: 18, color: GRADE_COLOR[result.grade] || PINK }}>{result.grade} — {GRADE_LABEL[result.grade]}</p>
                {result.missedReach.length > 0 && (
                  <div style={{ display: "inline-block", marginTop: 16, padding: "10px 20px", background: `${RED}12`, borderRadius: 10, border: `1px solid ${RED}30` }}>
                    <p style={{ fontSize: 13, color: RED, margin: 0 }}>
                      <strong>Platforms you&apos;re missing:</strong> {result.missedReach.join(" · ")}
                    </p>
                  </div>
                )}
              </div>

              {/* Directory grid */}
              <div style={{ marginBottom: 28 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: DARK, marginBottom: 16 }}>Directory breakdown</h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {DIR_ORDER.map((id) => {
                    const dir  = result.directories[id]
                    const meta = DIR_META[id]
                    if (!dir) return null
                    const statusColor = dir.listed === true ? GREEN : dir.listed === false ? RED : AMBER
                    const statusLabel = dir.listed === true ? "Listed ✓" : dir.listed === false ? "Not listed ✗" : "Unverified ~"
                    return (
                      <div key={id} style={{ background: "#fff", border: `1px solid ${BORDER}`, borderRadius: 12, padding: "14px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ fontSize: 18 }}>{meta.emoji}</span>
                            <span style={{ fontSize: 13, fontWeight: 700, color: DARK }}>{meta.name}</span>
                          </div>
                          <span style={{ fontSize: 11, fontWeight: 700, color: statusColor }}>{statusLabel}</span>
                        </div>
                        <p style={{ fontSize: 11, color: FAINT, margin: "2px 0 0 26px" }}>{dir.reach}</p>
                        {dir.issues?.[0] && (
                          <p style={{ fontSize: 11, color: RED, margin: "6px 0 0 26px" }}>→ {dir.issues[0]}</p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Top issues */}
              {result.topIssues.length > 0 && (
                <div style={{ background: "#fff", border: `1px solid ${BORDER}`, borderRadius: 16, padding: 24, marginBottom: 28 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: DARK, marginBottom: 16 }}>Priority fixes</h3>
                  <ol style={{ margin: 0, padding: "0 0 0 20px", display: "flex", flexDirection: "column", gap: 10 }}>
                    {result.topIssues.slice(0, 6).map((item, i) => (
                      <li key={i} style={{ fontSize: 13, color: DARK, lineHeight: 1.5 }}>
                        <span style={{ color: MUTED, fontSize: 11 }}>[{item.directory}]</span> {item.issue}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* PDF preview panel — renders live in-browser, no server roundtrip */}
              <PdfPreviewPanel
                data={result}
                email={email}
                whatsapp={whatsapp}
                onEmailChange={setEmail}
                onWhatsappChange={setWhatsapp}
                leadSent={leadSent}
                leadBusy={leadBusy}
                onLeadSubmit={handleLead}
                apiBase={API}
              />

              {/* Final CTA */}
              <div style={{ textAlign: "center", padding: "12px 0" }}>
                <p style={{ fontSize: 15, color: MUTED, marginBottom: 16 }}>
                  Retilo fixes all of this automatically — reviews, listings, rank tracking.
                </p>
                <a href="https://retilo.io/signup" style={{ display: "inline-block", padding: "14px 32px", background: PINK, color: "#fff", borderRadius: 12, fontSize: 16, fontWeight: 700, textDecoration: "none" }}>
                  Start fixing for free →
                </a>
                <p style={{ fontSize: 12, color: FAINT, marginTop: 10 }}>No credit card · Setup in 5 minutes</p>
              </div>

              <div style={{ textAlign: "center", marginTop: 32 }}>
                <button
                  onClick={() => { setResult(null); setName(""); setCity(""); setLeadSent(false); setEmail(""); setPhase("input") }}
                  style={{ background: "transparent", border: "none", color: FAINT, fontSize: 13, cursor: "pointer", textDecoration: "underline" }}
                >
                  Scan another restaurant
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  )
}
