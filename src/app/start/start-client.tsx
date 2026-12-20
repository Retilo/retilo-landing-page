"use client"

import { useState, useRef, useEffect, useCallback } from "react"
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
const SUCCESS = "#4ade80"

type Step = "info" | "contact" | "done"

const DEFAULT_HIGHLIGHTS = ["Food Quality", "Service", "Ambiance"]

interface Place { placeId: string; name: string; address: string }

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
              width: 28, height: 28, borderRadius: "50%", display: "flex",
              alignItems: "center", justifyContent: "center",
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

// ── Highlights tag input ───────────────────────────────────────────────────────
function TagInput({ tags, onChange }: { tags: string[]; onChange: (t: string[]) => void }) {
  const [input, setInput] = useState("")

  const add = (val: string) => {
    const v = val.trim().replace(/,/g, "").substring(0, 40)
    if (v && !tags.includes(v) && tags.length < 10) onChange([...tags, v])
    setInput("")
  }

  const remove = (t: string) => onChange(tags.filter(x => x !== t))

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontSize: 13, fontWeight: 600, color: MUTED }}>What are you known for?</label>
      <div style={{
        display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center",
        background: INPUT, border: `1px solid ${BORDER}`, borderRadius: 12,
        padding: "10px 12px", minHeight: 50,
      }}>
        {tags.map(t => (
          <span key={t} style={{
            display: "inline-flex", alignItems: "center", gap: 5,
            background: PURPLE + "30", border: `1px solid ${PURPLE}50`,
            borderRadius: 20, padding: "3px 10px 3px 12px",
            fontSize: 13, fontWeight: 500, color: TEXT,
          }}>
            {t}
            <button
              onClick={() => remove(t)}
              style={{ background: "none", border: "none", color: MUTED, cursor: "pointer", padding: 0, lineHeight: 1, fontSize: 15 }}
            >×</button>
          </span>
        ))}
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(input) }
            if (e.key === "Backspace" && !input && tags.length) remove(tags[tags.length - 1])
          }}
          onBlur={() => input.trim() && add(input)}
          placeholder={tags.length === 0 ? "e.g. Biryani, Rooftop seating…" : "Add more…"}
          style={{
            background: "none", border: "none", outline: "none", color: TEXT,
            fontSize: 13, fontFamily: "inherit", flex: 1, minWidth: 120,
          }}
        />
      </div>
      <p style={{ fontSize: 12, color: FAINT, margin: 0 }}>
        Press Enter after each one · Customers tap these when writing their review
      </p>
    </div>
  )
}

// ── Places autocomplete field ──────────────────────────────────────────────────
function PlacesField({
  value, onChange, onSelect,
}: {
  value: string
  onChange: (v: string) => void
  onSelect: (place: Place) => void
}) {
  const [suggestions, setSuggestions] = useState<Place[]>([])
  const [open, setOpen]               = useState(false)
  const [searching, setSearching]     = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  const search = useCallback(async (q: string) => {
    if (q.length < 2) { setSuggestions([]); setOpen(false); return }
    setSearching(true)
    try {
      const res  = await fetch(`/api/places?q=${encodeURIComponent(q)}`)
      const data = await res.json()
      setSuggestions(data.predictions || [])
      setOpen((data.predictions || []).length > 0)
    } catch { setSuggestions([]) } finally { setSearching(false) }
  }, [])

  const handleChange = (v: string) => {
    onChange(v)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => search(v), 400)
  }

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <label style={{ fontSize: 13, fontWeight: 600, color: MUTED, display: "block", marginBottom: 6 }}>
        Restaurant / business name
      </label>
      <div style={{ position: "relative" }}>
        <input
          value={value}
          onChange={e => handleChange(e.target.value)}
          placeholder="e.g. Spice Garden, Bengaluru"
          autoFocus
          style={{
            background: INPUT, border: `1px solid ${BORDER}`, borderRadius: 12,
            padding: "13px 40px 13px 14px", fontSize: 15, color: TEXT, outline: "none",
            fontFamily: "inherit", width: "100%", boxSizing: "border-box",
            transition: "border-color 0.2s",
          }}
          onFocus={e => { e.currentTarget.style.borderColor = PURPLE; if (suggestions.length > 0) setOpen(true) }}
          onBlur={e =>  { e.currentTarget.style.borderColor = BORDER  }}
        />
        {searching && (
          <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", fontSize: 12, color: MUTED }}>
            …
          </span>
        )}
      </div>

      {open && suggestions.length > 0 && (
        <div style={{
          position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, zIndex: 100,
          background: "#1a1a2e", border: `1px solid ${BORDER}`, borderRadius: 14,
          overflow: "hidden", boxShadow: "0 16px 48px rgba(0,0,0,0.6)",
        }}>
          {suggestions.map((s, i) => (
            <button
              key={s.placeId}
              onMouseDown={e => { e.preventDefault(); onSelect(s); setOpen(false); setSuggestions([]) }}
              style={{
                display: "flex", alignItems: "flex-start", gap: 10, width: "100%",
                padding: "12px 14px", background: "transparent", border: "none",
                borderBottom: i < suggestions.length - 1 ? `1px solid ${BORDER}` : "none",
                cursor: "pointer", textAlign: "left", fontFamily: "inherit",
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "#25253a" }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "transparent" }}
            >
              <span style={{ fontSize: 16, marginTop: 1 }}>📍</span>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: TEXT }}>{s.name}</div>
                <div style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>{s.address}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────
export default function StartClient() {
  const [step, setStep]               = useState<Step>("info")
  const [businessName, setBusiness]   = useState("")
  const [selectedPlace, setSelected]  = useState<Place | null>(null)
  const [reviewUrl, setReviewUrl]     = useState("")
  const [showManualUrl, setManualUrl] = useState(false)
  const [highlights, setHighlights]   = useState<string[]>(DEFAULT_HIGHLIGHTS)
  const [email, setEmail]             = useState("")
  const [phone, setPhone]             = useState("")
  const [loading, setLoading]         = useState(false)
  const [error, setError]             = useState("")
  const [result, setResult]           = useState<Result | null>(null)
  const [copied, setCopied]           = useState(false)
  const qrRef = useRef<HTMLDivElement>(null)

  const handlePlaceSelect = (place: Place) => {
    setBusiness(place.name)
    setSelected(place)
    // Build review URL from place_id — no manual paste needed
    setReviewUrl(`https://search.google.com/local/writereview?placeid=${place.placeId}`)
    setManualUrl(false)
    setError("")
  }

  const clearPlace = () => {
    setSelected(null)
    setReviewUrl("")
  }

  const goToContact = () => {
    if (!businessName.trim()) { setError("Enter your restaurant or business name"); return }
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
        body: JSON.stringify({ businessName, reviewUrl, email, phone, highlights }),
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
      <a href="/" style={{ marginBottom: 40, display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
        <img src="/logo.png" alt="Retilo" style={{ width: 36, height: 36, borderRadius: 10 }} />
        <span style={{ fontSize: 20, fontWeight: 800, color: TEXT, letterSpacing: "-0.5px", fontFamily: "inherit" }}>retilo</span>
      </a>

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

            {/* Business name + autocomplete */}
            {selectedPlace ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: MUTED }}>Restaurant / business name</label>
                <div style={{
                  display: "flex", alignItems: "center", gap: 10,
                  background: "#0d1f14", border: `1px solid #166534`,
                  borderRadius: 12, padding: "12px 14px",
                }}>
                  <span style={{ fontSize: 18 }}>✅</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: SUCCESS }}>{selectedPlace.name}</div>
                    <div style={{ fontSize: 12, color: "#86efac", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{selectedPlace.address}</div>
                  </div>
                  <button
                    onClick={clearPlace}
                    style={{ background: "none", border: "none", color: MUTED, fontSize: 16, cursor: "pointer", padding: "0 4px", lineHeight: 1 }}
                    title="Clear"
                  >×</button>
                </div>
                <p style={{ margin: 0, fontSize: 12, color: "#4ade80" }}>
                  Connected to Google Maps — review link auto-detected
                </p>
              </div>
            ) : (
              <PlacesField
                value={businessName}
                onChange={v => { setBusiness(v); if (selectedPlace) setSelected(null) }}
                onSelect={handlePlaceSelect}
              />
            )}

            <TagInput tags={highlights} onChange={setHighlights} />

            {/* Manual URL fallback */}
            {!selectedPlace && (
              <div>
                {!showManualUrl ? (
                  <button
                    onClick={() => setManualUrl(true)}
                    style={{ background: "none", border: "none", color: FAINT, fontSize: 12, cursor: "pointer", padding: 0, textDecoration: "underline", fontFamily: "inherit" }}
                  >
                    My business isn&apos;t showing up? Enter Google review URL manually →
                  </button>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <Field
                      label="Your Google review link"
                      placeholder="https://g.page/r/…/review"
                      value={reviewUrl}
                      onChange={e => setReviewUrl(e.target.value)}
                      hint="In Google Business Profile → Promote → Ask for reviews → Copy link"
                    />
                    <button
                      onClick={() => { setManualUrl(false); setReviewUrl("") }}
                      style={{ background: "none", border: "none", color: FAINT, fontSize: 12, cursor: "pointer", padding: 0, textAlign: "left", fontFamily: "inherit" }}
                    >
                      ← Back to search
                    </button>
                  </div>
                )}
              </div>
            )}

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
                We&apos;ll email you a login link to access your QR code and dashboard anytime.
              </p>
            </div>

            {/* Summary pill */}
            <div style={{ background: "#0f0f1f", border: `1px solid ${BORDER}`, borderRadius: 10, padding: "10px 14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 16 }}>🏪</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: TEXT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{businessName}</div>
                  {selectedPlace && <div style={{ fontSize: 11, color: SUCCESS, marginTop: 1 }}>Google Maps connected</div>}
                </div>
              </div>
              {highlights.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 8 }}>
                  {highlights.map(h => (
                    <span key={h} style={{ fontSize: 11, color: MUTED, background: BORDER, borderRadius: 20, padding: "2px 8px" }}>{h}</span>
                  ))}
                </div>
              )}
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
              style={{ background: "none", border: "none", color: MUTED, fontSize: 13, cursor: "pointer", padding: 0, fontFamily: "inherit" }}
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
                  color: copied ? SUCCESS : MUTED, fontSize: 14, fontWeight: 600,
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

      <p style={{ marginTop: 24, fontSize: 12, color: FAINT, textAlign: "center" }}>
        <a href="/terms" style={{ color: FAINT }}>Terms</a>
        {" · "}
        <a href="/privacy" style={{ color: FAINT }}>Privacy</a>
      </p>
    </div>
  )
}
