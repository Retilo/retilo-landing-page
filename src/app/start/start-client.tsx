"use client"

import { useState, useRef } from "react"
import dynamic from "next/dynamic"

const QRCodeSVG = dynamic(() => import("qrcode.react").then(m => m.QRCodeSVG), { ssr: false })

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.retilo.io"

// ── Design tokens ──────────────────────────────────────────────────────────────
const PINK   = "#ec4899"
const PURPLE = "#7c3aed"
const BG     = "#0a0a0f"
const CARD   = "#13131f"
const BORDER = "#1f1f35"
const TEXT   = "#f1f5f9"
const MUTED  = "#94a3b8"
const FAINT  = "#475569"
const INPUT  = "#0f0f1f"

type Step = "info" | "contact" | "done"

interface Result {
  slug: string
  reviewFlowUrl: string
  dashboardUrl: string
}

// ── Step indicator ─────────────────────────────────────────────────────────────
function Steps({ current }: { current: Step }) {
  const steps: { key: Step; label: string }[] = [
    { key: "info",    label: "Your business" },
    { key: "contact", label: "Your email"    },
    { key: "done",    label: "QR ready"      },
  ]
  const idx = steps.findIndex(s => s.key === current)
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, marginBottom: 36 }}>
      {steps.map((s, i) => (
        <div key={s.key} style={{ display: "flex", alignItems: "center", flex: i < steps.length - 1 ? 1 : "none" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            <div style={{
              width: 28, height: 28, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 12, fontWeight: 700,
              background: i <= idx ? PURPLE : BORDER,
              color: i <= idx ? "#fff" : FAINT,
              transition: "background 0.3s",
            }}>
              {i < idx ? "✓" : i + 1}
            </div>
            <span style={{ fontSize: 11, color: i <= idx ? TEXT : FAINT, whiteSpace: "nowrap" }}>{s.label}</span>
          </div>
          {i < steps.length - 1 && (
            <div style={{ flex: 1, height: 2, background: i < idx ? PURPLE : BORDER, margin: "0 8px", marginBottom: 20, transition: "background 0.3s" }} />
          )}
        </div>
      ))}
    </div>
  )
}

// ── Input component ────────────────────────────────────────────────────────────
function Field({ label, hint, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontSize: 13, fontWeight: 600, color: MUTED }}>{label}</label>
      <input
        {...props}
        style={{
          background: INPUT, border: `1px solid ${BORDER}`, borderRadius: 12,
          padding: "13px 14px", fontSize: 15, color: TEXT, outline: "none",
          fontFamily: "inherit", width: "100%", boxSizing: "border-box",
          transition: "border-color 0.2s",
          ...props.style,
        }}
        onFocus={e => { e.currentTarget.style.borderColor = PURPLE }}
        onBlur={e =>  { e.currentTarget.style.borderColor = BORDER  }}
      />
      {hint && <p style={{ fontSize: 12, color: FAINT, margin: 0, lineHeight: 1.5 }}>{hint}</p>}
    </div>
  )
}

// ── Primary button ─────────────────────────────────────────────────────────────
function Btn({ children, loading, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      style={{
        width: "100%", padding: "15px", borderRadius: 14, border: "none",
        background: `linear-gradient(135deg, ${PURPLE}, ${PINK})`,
        color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer",
        opacity: (props.disabled || loading) ? 0.5 : 1,
        transition: "opacity 0.2s, transform 0.1s",
        fontFamily: "inherit",
        ...props.style,
      }}
      onMouseDown={e => { if (!props.disabled && !loading) (e.currentTarget as HTMLButtonElement).style.transform = "scale(0.98)" }}
      onMouseUp={e =>   { (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)" }}
    >
      {loading ? "Please wait…" : children}
    </button>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────
export default function StartClient() {
  const [step, setStep]           = useState<Step>("info")
  const [businessName, setBusiness] = useState("")
  const [reviewUrl, setReviewUrl]   = useState("")
  const [email, setEmail]           = useState("")
  const [phone, setPhone]           = useState("")
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState("")
  const [result, setResult]         = useState<Result | null>(null)
  const [copied, setCopied]         = useState(false)
  const qrRef = useRef<HTMLDivElement>(null)

  const goToContact = () => {
    if (!businessName.trim()) { setError("Enter your restaurant name"); return }
    setError("")
    setStep("contact")
  }

  const submit = async () => {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email"); return
    }
    setError("")
    setLoading(true)
    try {
      const res = await fetch(`${API}/v1/public/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessName, reviewUrl, email, phone }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || "Something went wrong")
      setResult(data.data)
      setStep("done")
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  const downloadQR = () => {
    const svg = qrRef.current?.querySelector("svg")
    if (!svg) return
    const data = new XMLSerializer().serializeToString(svg)
    const blob = new Blob([data], { type: "image/svg+xml" })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement("a")
    a.href = url
    a.download = `${result?.slug || "retilo"}-review-qr.svg`
    a.click()
    URL.revokeObjectURL(url)
  }

  const copyLink = () => {
    if (!result?.reviewFlowUrl) return
    navigator.clipboard?.writeText(result.reviewFlowUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div style={{ minHeight: "100svh", background: BG, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px 16px", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>

      {/* Logo */}
      <div style={{ marginBottom: 40, display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: `linear-gradient(135deg, ${PURPLE}, ${PINK})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontSize: 18 }}>R</span>
        </div>
        <span style={{ fontSize: 20, fontWeight: 800, color: TEXT, letterSpacing: "-0.5px" }}>Retilo</span>
      </div>

      {/* Card */}
      <div style={{ width: "100%", maxWidth: 440, background: CARD, borderRadius: 24, border: `1px solid ${BORDER}`, padding: "36px 32px", boxShadow: "0 24px 64px rgba(0,0,0,0.5)" }}>

        <Steps current={step} />

        {/* ── Step 1: Business info ── */}
        {step === "info" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div>
              <h1 style={{ margin: "0 0 6px", fontSize: 24, fontWeight: 800, color: TEXT, letterSpacing: "-0.5px" }}>
                Get your Google review QR
              </h1>
              <p style={{ margin: 0, fontSize: 14, color: MUTED, lineHeight: 1.6 }}>
                Customers scan → AI writes the review → 1 tap posts to Google. Free, live in 60 seconds.
              </p>
            </div>

            <Field
              label="Restaurant / business name"
              placeholder="e.g. Spice Garden"
              value={businessName}
              onChange={e => setBusiness(e.target.value)}
              onKeyDown={e => e.key === "Enter" && goToContact()}
              autoFocus
            />

            <Field
              label="Your Google review link"
              placeholder="https://g.page/r/…/review"
              value={reviewUrl}
              onChange={e => setReviewUrl(e.target.value)}
              hint={`In Google Business Profile → Promote → Ask for reviews → Copy link`}
              onKeyDown={e => e.key === "Enter" && goToContact()}
            />

            {error && <p style={{ margin: 0, fontSize: 13, color: "#f87171" }}>{error}</p>}

            <Btn onClick={goToContact}>Create my QR code →</Btn>

            <p style={{ margin: 0, fontSize: 12, color: FAINT, textAlign: "center" }}>
              No credit card · No app download · Cancel anytime
            </p>
          </div>
        )}

        {/* ── Step 2: Contact ── */}
        {step === "contact" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div>
              <h2 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 800, color: TEXT, letterSpacing: "-0.5px" }}>
                Where should we send it?
              </h2>
              <p style={{ margin: 0, fontSize: 14, color: MUTED, lineHeight: 1.6 }}>
                We'll email you a login link to access your QR code and dashboard anytime.
              </p>
            </div>

            <Field
              label="Your email"
              type="email"
              placeholder="owner@restaurant.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === "Enter" && submit()}
              autoFocus
            />

            <Field
              label="Phone (optional)"
              type="tel"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              onKeyDown={e => e.key === "Enter" && submit()}
            />

            {error && <p style={{ margin: 0, fontSize: 13, color: "#f87171" }}>{error}</p>}

            <Btn onClick={submit} loading={loading}>Get my QR code →</Btn>

            <button
              onClick={() => { setStep("info"); setError("") }}
              style={{ background: "none", border: "none", color: MUTED, fontSize: 13, cursor: "pointer", padding: 0 }}
            >
              ← Back
            </button>
          </div>
        )}

        {/* ── Step 3: Done ── */}
        {step === "done" && result && (
          <div style={{ display: "flex", flexDirection: "column", gap: 24, alignItems: "center" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 40, marginBottom: 8 }}>🎉</div>
              <h2 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 800, color: TEXT, letterSpacing: "-0.5px" }}>
                Your QR code is live!
              </h2>
              <p style={{ margin: 0, fontSize: 14, color: MUTED, lineHeight: 1.6 }}>
                Print this on your table card, standee, or receipt. Check your email for the dashboard link.
              </p>
            </div>

            {/* QR */}
            <div
              ref={qrRef}
              style={{
                background: "#fff", borderRadius: 20, padding: 20,
                display: "flex", flexDirection: "column", alignItems: "center", gap: 12,
              }}
            >
              <QRCodeSVG
                value={result.reviewFlowUrl}
                size={180}
                fgColor="#0a0a0f"
                bgColor="transparent"
                level="M"
              />
              <p style={{ margin: 0, fontSize: 11, color: "#475569", fontFamily: "monospace", wordBreak: "break-all", textAlign: "center", maxWidth: 180 }}>
                {result.reviewFlowUrl}
              </p>
            </div>

            {/* Actions */}
            <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
              <Btn onClick={downloadQR} style={{ background: `linear-gradient(135deg, ${PURPLE}, ${PINK})` }}>
                ↓ Download QR (SVG)
              </Btn>

              <button
                onClick={copyLink}
                style={{
                  width: "100%", padding: "13px", borderRadius: 14,
                  background: "transparent", border: `1px solid ${BORDER}`,
                  color: copied ? "#4ade80" : MUTED, fontSize: 14, fontWeight: 600,
                  cursor: "pointer", fontFamily: "inherit", transition: "color 0.2s",
                }}
              >
                {copied ? "✓ Copied!" : "Copy review link"}
              </button>

              <a
                href={result.dashboardUrl}
                style={{
                  display: "block", textAlign: "center", padding: "13px", borderRadius: 14,
                  background: "#1a1a2e", border: `1px solid ${BORDER}`,
                  color: TEXT, fontSize: 14, fontWeight: 600, textDecoration: "none",
                }}
              >
                Open dashboard →
              </a>
            </div>

            <p style={{ margin: 0, fontSize: 12, color: FAINT, textAlign: "center" }}>
              We also emailed you a login link at <strong style={{ color: MUTED }}>{email}</strong>
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <p style={{ marginTop: 24, fontSize: 12, color: FAINT, textAlign: "center" }}>
        By continuing you agree to our{" "}
        <a href="/terms" style={{ color: MUTED }}>Terms</a> ·{" "}
        <a href="/privacy" style={{ color: MUTED }}>Privacy</a>
      </p>
    </div>
  )
}
