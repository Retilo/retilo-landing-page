import { notFound } from "next/navigation"

const API = process.env.NEXT_PUBLIC_API_URL ?? "https://api.retilo.io"

const PINK   = "#D94F8A"
const DARK   = "oklch(0.14 0.008 270)"
const MUTED  = "oklch(0.55 0.008 270)"
const FAINT  = "oklch(0.65 0.008 270)"
const BORDER = "oklch(0.91 0.008 350)"
const GREEN  = "oklch(0.50 0.18 145)"
const AMBER  = "oklch(0.55 0.18 75)"
const RED    = "oklch(0.52 0.22 25)"

const GRADE_COLOR: Record<string, string> = { A: GREEN, B: "oklch(0.50 0.18 240)", C: AMBER, D: RED }
const GRADE_LABEL: Record<string, string> = { A: "Excellent", B: "Good", C: "Needs Work", D: "Critical" }

const DIR_META: Record<string, { emoji: string }> = {
  google: { emoji: "🔍" }, justdial: { emoji: "📞" }, zomato: { emoji: "🍽️" },
  swiggy: { emoji: "🛵" }, magicpin: { emoji: "📍" }, sulekha: { emoji: "📋" },
  dineout: { emoji: "🥂" }, ai: { emoji: "🤖" },
}

const DIR_ORDER = ["google", "justdial", "zomato", "swiggy", "magicpin", "sulekha", "dineout", "ai"]

async function fetchReport(id: string) {
  try {
    const res = await fetch(`${API}/v1/public/listing/report/${id}`, { next: { revalidate: 300 } })
    if (!res.ok) return null
    const json = await res.json()
    return json.data ?? null
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const report = await fetchReport(id)
  if (!report) return { title: "Report not found — Retilo" }
  return {
    title: `${report.name} Visibility Report — Retilo`,
    description: `Online visibility score: ${report.score}/100. See where ${report.name} is missing across Google, JustDial, Zomato and more.`,
  }
}

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const report = await fetchReport(id)

  if (!report) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "system-ui, -apple-system, sans-serif", padding: 24, background: "#fafafa" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>⏳</div>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: DARK, marginBottom: 8 }}>Report expired</h1>
        <p style={{ fontSize: 15, color: MUTED, marginBottom: 24, textAlign: "center", maxWidth: 360 }}>
          Visibility reports are saved for 48 hours. Run a new scan to get fresh results.
        </p>
        <a href="/check" style={{ padding: "12px 28px", background: PINK, color: "#fff", borderRadius: 10, fontSize: 15, fontWeight: 700, textDecoration: "none" }}>
          Scan my restaurant →
        </a>
      </div>
    )
  }

  const scanDate = new Date(report.scannedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })

  return (
    <div style={{ minHeight: "100vh", background: "#fafafa", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      {/* Nav */}
      <nav style={{ padding: "18px 24px", borderBottom: `1px solid ${BORDER}`, background: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <a href="/" style={{ fontWeight: 800, fontSize: 18, color: PINK, textDecoration: "none" }}>retilo</a>
        <a href="https://retilo.io/signup" style={{ padding: "8px 18px", background: PINK, color: "#fff", borderRadius: 8, fontSize: 14, fontWeight: 600, textDecoration: "none" }}>
          Fix my restaurant free →
        </a>
      </nav>

      <div style={{ maxWidth: 680, margin: "0 auto", padding: "0 20px 80px" }}>

        {/* Header */}
        <div style={{ textAlign: "center", padding: "48px 0 32px" }}>
          <div style={{ display: "inline-block", padding: "5px 14px", background: `${PINK}15`, borderRadius: 20, fontSize: 11, fontWeight: 600, color: PINK, marginBottom: 16, letterSpacing: "0.06em" }}>
            RESTAURANT VISIBILITY REPORT
          </div>
          <h1 style={{ fontSize: "clamp(24px, 5vw, 36px)", fontWeight: 800, color: DARK, marginBottom: 4, letterSpacing: "-0.02em" }}>
            {report.name}
          </h1>
          <p style={{ fontSize: 15, color: MUTED }}>{report.city} · Scanned {scanDate}</p>
        </div>

        {/* Score */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 130, height: 130, borderRadius: "50%", border: `5px solid ${GRADE_COLOR[report.grade] || PINK}`, background: `${GRADE_COLOR[report.grade] || PINK}10`, marginBottom: 12 }}>
            <span style={{ fontSize: 40, fontWeight: 800, color: GRADE_COLOR[report.grade] || PINK, lineHeight: 1 }}>{report.score}</span>
            <span style={{ fontSize: 12, color: MUTED }}>/ 100</span>
          </div>
          <p style={{ fontWeight: 700, fontSize: 18, color: GRADE_COLOR[report.grade] || PINK }}>
            {report.grade} — {GRADE_LABEL[report.grade]}
          </p>
          {report.missedReach?.length > 0 && (
            <div style={{ display: "inline-block", marginTop: 14, padding: "10px 20px", background: `${RED}10`, borderRadius: 10, border: `1px solid ${RED}30` }}>
              <p style={{ fontSize: 13, color: RED, margin: 0 }}>
                <strong>Platforms being missed:</strong> {report.missedReach.join(" · ")}
              </p>
            </div>
          )}
        </div>

        {/* Directory grid */}
        <div style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: DARK, marginBottom: 16 }}>Directory presence</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {DIR_ORDER.map((id) => {
              const dir  = report.directories?.[id]
              const meta = DIR_META[id]
              if (!dir) return null
              const statusColor = dir.listed === true ? GREEN : dir.listed === false ? RED : AMBER
              const statusLabel = dir.listed === true ? "Listed ✓" : dir.listed === false ? "Not listed ✗" : "Unverified ~"
              return (
                <div key={id} style={{ background: "#fff", border: `1px solid ${BORDER}`, borderRadius: 12, padding: "14px 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 18 }}>{meta.emoji}</span>
                      <span style={{ fontSize: 13, fontWeight: 700, color: DARK }}>{dir.name}</span>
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

        {/* Priority fixes */}
        {report.topIssues?.length > 0 && (
          <div style={{ background: "#fff", border: `1px solid ${BORDER}`, borderRadius: 16, padding: 24, marginBottom: 32 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: DARK, marginBottom: 16 }}>Priority fixes</h2>
            <ol style={{ margin: 0, padding: "0 0 0 20px", display: "flex", flexDirection: "column", gap: 10 }}>
              {report.topIssues.slice(0, 6).map((item: { directory: string; issue: string }, i: number) => (
                <li key={i} style={{ fontSize: 13, color: DARK, lineHeight: 1.5 }}>
                  <span style={{ color: MUTED, fontSize: 11 }}>[{item.directory}]</span> {item.issue}
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* PDF + share */}
        <div style={{ display: "flex", gap: 10, marginBottom: 40, flexWrap: "wrap" }}>
          <a
            href={`${API}/v1/public/listing/report/${id}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ flex: 1, minWidth: 160, padding: "12px 20px", background: PINK, color: "#fff", borderRadius: 10, fontSize: 14, fontWeight: 700, textDecoration: "none", textAlign: "center" }}
          >
            ↓ Download PDF report
          </a>
          <a
            href="/check"
            style={{ flex: 1, minWidth: 160, padding: "12px 20px", background: "#fff", color: DARK, border: `1px solid ${BORDER}`, borderRadius: 10, fontSize: 14, fontWeight: 600, textDecoration: "none", textAlign: "center" }}
          >
            Scan another restaurant →
          </a>
        </div>

        {/* CTA */}
        <div style={{ background: "oklch(0.14 0.008 270)", borderRadius: 20, padding: "36px 28px", textAlign: "center" }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: "#ffffff", marginBottom: 10, letterSpacing: "-0.02em" }}>
            Retilo fixes all of this for you
          </h2>
          <p style={{ fontSize: 14, color: "#aaaaaa", marginBottom: 24, lineHeight: 1.6 }}>
            Automated listing updates · AI review replies · Swiggy rank tracking · Missed call recovery
          </p>
          <a
            href="https://retilo.io/signup"
            style={{ display: "inline-block", padding: "14px 36px", background: PINK, color: "#fff", borderRadius: 12, fontSize: 16, fontWeight: 700, textDecoration: "none" }}
          >
            Start free →
          </a>
          <p style={{ fontSize: 12, color: "#555", marginTop: 12 }}>No credit card · 5-minute setup</p>
        </div>

        <p style={{ textAlign: "center", fontSize: 12, color: FAINT, marginTop: 32 }}>
          Generated by Retilo · Report ID: {id} · Valid 48 hours
        </p>
      </div>
    </div>
  )
}
