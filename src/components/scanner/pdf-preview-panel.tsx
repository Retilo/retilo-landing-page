"use client"

import { useState } from "react"
import { BlobProvider, PDFDownloadLink } from "@react-pdf/renderer"
import { RestaurantVisibilityReport } from "./pdf-document"

const PINK  = "#D94F8A"
const DARK  = "oklch(0.14 0.008 270)"
const MUTED = "oklch(0.55 0.008 270)"
const FAINT = "oklch(0.65 0.008 270)"
const BORDER= "oklch(0.91 0.008 350)"

interface ScanData {
  name: string; city: string; score: number; grade: string
  directories: Record<string, unknown>
  topIssues: { directory: string; issue: string; critical: boolean }[]
  missedReach: string[]; googleData: Record<string, unknown> | null
  reportId: string; scannedAt: string
}

interface Props {
  data: ScanData
  email: string
  whatsapp: string
  onEmailChange: (v: string) => void
  onWhatsappChange: (v: string) => void
  leadSent: boolean
  leadBusy: boolean
  onLeadSubmit: (e: React.FormEvent) => void
  apiBase: string
}

export function PdfPreviewPanel({
  data, email, whatsapp, onEmailChange, onWhatsappChange,
  leadSent, leadBusy, onLeadSubmit, apiBase,
}: Props) {
  const [previewOpen, setPreviewOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const filename = `retilo-visibility-${data.name.replace(/\s+/g, "-").toLowerCase()}.pdf`

  const copyLink = () => {
    navigator.clipboard.writeText(`https://retilo.io/report/${data.reportId}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <BlobProvider document={<RestaurantVisibilityReport data={data} />}>
      {({ blob, url, loading, error: pdfError }) => (
        <div>
          {/* ── Preview strip ─────────────────────────────────────────────── */}
          <div style={{
            background: "oklch(0.14 0.008 270)",
            borderRadius: 20,
            overflow: "hidden",
            marginBottom: 24,
          }}>
            {/* Header */}
            <div style={{ padding: "24px 28px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <p style={{ fontSize: 11, color: "#888", margin: "0 0 4px", letterSpacing: "0.06em" }}>PDF REPORT READY</p>
                <h3 style={{ fontSize: 20, fontWeight: 800, color: "#fff", margin: 0, letterSpacing: "-0.02em" }}>
                  {loading ? "Rendering your report…" : "Your visibility report is ready"}
                </h3>
                {!loading && (
                  <p style={{ fontSize: 13, color: "#aaa", margin: "4px 0 0" }}>
                    {data.name} · {data.city} · Score: {data.score}/100
                  </p>
                )}
              </div>
              {loading && (
                <div style={{ width: 32, height: 32, border: "3px solid #333", borderTopColor: PINK, borderRadius: "50%", animation: "spin 0.8s linear infinite", flexShrink: 0 }} />
              )}
            </div>

            {/* PDF iframe preview — only show when blob is ready and user toggled it */}
            {!loading && url && (
              <>
                <div style={{ padding: "0 28px 8px", display: "flex", gap: 10 }}>
                  <button
                    onClick={() => setPreviewOpen((v) => !v)}
                    style={{ padding: "8px 16px", background: "#2a2a2a", color: "#fff", border: "1px solid #333", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}
                  >
                    {previewOpen ? "Hide preview ↑" : "Preview PDF ↓"}
                  </button>
                </div>

                {previewOpen && (
                  <div style={{ margin: "0 28px 20px", borderRadius: 10, overflow: "hidden", border: "1px solid #333", height: 520 }}>
                    <iframe
                      src={`${url}#view=FitH`}
                      style={{ width: "100%", height: "100%", border: "none", display: "block" }}
                      title="Visibility Report Preview"
                    />
                  </div>
                )}
              </>
            )}

            {/* Lead capture / download */}
            <div style={{ padding: "4px 28px 28px" }}>
              {!leadSent ? (
                <>
                  <p style={{ fontSize: 13, color: "#aaa", marginBottom: 14 }}>
                    Enter your email to unlock the download + get a personalised fix plan.
                  </p>
                  <form onSubmit={onLeadSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => onEmailChange(e.target.value)}
                      placeholder="your@email.com"
                      style={{ padding: "11px 14px", background: "#1a1a1a", border: "1px solid #333", borderRadius: 10, fontSize: 14, color: "#fff", outline: "none" }}
                    />
                    <input
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => onWhatsappChange(e.target.value)}
                      placeholder="WhatsApp number (optional — for quick follow-up)"
                      style={{ padding: "11px 14px", background: "#1a1a1a", border: "1px solid #333", borderRadius: 10, fontSize: 14, color: "#fff", outline: "none" }}
                    />
                    <button
                      type="submit"
                      disabled={leadBusy || !email}
                      style={{ padding: "13px", background: leadBusy || !email ? "#333" : PINK, color: "#fff", border: "none", borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: leadBusy || !email ? "not-allowed" : "pointer", transition: "background 0.15s" }}
                    >
                      {leadBusy ? "Sending…" : "Get my free report →"}
                    </button>
                  </form>
                </>
              ) : (
                <div>
                  <p style={{ fontSize: 13, color: "#aaa", marginBottom: 16 }}>
                    ✅ Check your inbox! Also download directly:
                  </p>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {/* Client-side PDF download — no server needed */}
                    {url && blob ? (
                      <a
                        href={url}
                        download={filename}
                        style={{ flex: 1, minWidth: 160, padding: "12px 20px", background: PINK, color: "#fff", borderRadius: 10, fontSize: 14, fontWeight: 700, textDecoration: "none", textAlign: "center" }}
                      >
                        ↓ Download PDF
                      </a>
                    ) : (
                      <a
                        href={`${apiBase}/v1/public/listing/report/${data.reportId}/pdf`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ flex: 1, minWidth: 160, padding: "12px 20px", background: PINK, color: "#fff", borderRadius: 10, fontSize: 14, fontWeight: 700, textDecoration: "none", textAlign: "center" }}
                      >
                        ↓ Download PDF
                      </a>
                    )}
                    <button
                      onClick={copyLink}
                      style={{ flex: 1, minWidth: 160, padding: "12px 20px", background: "#2a2a2a", color: "#fff", border: "1px solid #333", borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: "pointer" }}
                    >
                      {copied ? "Link copied! ✓" : "📎 Share report"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      )}
    </BlobProvider>
  )
}
