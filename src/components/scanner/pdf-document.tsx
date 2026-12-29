"use client"

import {
  Document, Page, View, Text, StyleSheet, Svg, Circle, Rect, Line,
} from "@react-pdf/renderer"

// react-pdf only supports hex/rgb — no oklch
const C = {
  pink:    "#D94F8A",
  dark:    "#1A1A2E",
  gray:    "#6B7280",
  light:   "#F9F5F7",
  white:   "#FFFFFF",
  green:   "#059669",
  amber:   "#D97706",
  red:     "#DC2626",
  blue:    "#2563EB",
  border:  "#E8DCE6",
  muted:   "#9CA3AF",
  bg:      "#FAF8FA",
}

const GRADE_COLOR: Record<string, string> = {
  A: C.green, B: C.blue, C: C.amber, D: C.red,
}
const GRADE_LABEL: Record<string, string> = {
  A: "Excellent", B: "Good", C: "Needs Work", D: "Critical",
}

const DIR_EMOJI: Record<string, string> = {
  google: "G", justdial: "JD", zomato: "Z", swiggy: "S",
  magicpin: "MP", sulekha: "SL", dineout: "D", ai: "AI",
}

const s = StyleSheet.create({
  page:         { backgroundColor: C.bg, fontFamily: "Helvetica", paddingBottom: 56 },

  // ── Cover band
  coverBand:    { backgroundColor: C.dark, padding: "36 48 32 48" },
  brandTag:     { fontSize: 10, color: C.pink, letterSpacing: 2, marginBottom: 4 },
  brandName:    { fontSize: 8, color: "#555577", letterSpacing: 3 },
  coverTitle:   { fontSize: 28, color: C.white, fontFamily: "Helvetica-Bold", marginTop: 20, lineHeight: 1.2 },
  coverSub:     { fontSize: 13, color: "#AAAACC", marginTop: 6 },

  // ── Score row inside cover
  scoreRow:     { flexDirection: "row", alignItems: "center", marginTop: 28, gap: 20 },
  scoreBox:     { width: 76, height: 76, borderRadius: 38, alignItems: "center", justifyContent: "center" },
  scoreNum:     { fontSize: 30, fontFamily: "Helvetica-Bold", color: C.white, lineHeight: 1 },
  scoreDenom:   { fontSize: 10, color: "#AAAACC", marginTop: 1 },
  gradeLabel:   { fontSize: 18, fontFamily: "Helvetica-Bold", color: C.white },
  gradeCaption: { fontSize: 11, color: "#AAAACC", marginTop: 3 },
  scanDate:     { fontSize: 10, color: "#777799", marginTop: 2 },

  // ── Sections
  section:      { marginHorizontal: 48, marginTop: 28 },
  sectionBar:   { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  sectionAccent:{ width: 4, height: 18, backgroundColor: C.pink, borderRadius: 2, marginRight: 10 },
  sectionTitle: { fontSize: 13, fontFamily: "Helvetica-Bold", color: C.dark },
  divider:      { height: 1, backgroundColor: C.border, marginBottom: 12 },

  // ── Google table
  tableRow:     { flexDirection: "row", paddingVertical: 7, paddingHorizontal: 10, borderRadius: 4 },
  tableLabel:   { fontSize: 10, color: C.gray, flex: 1 },
  tableValue:   { fontSize: 10, fontFamily: "Helvetica-Bold", color: C.dark, textAlign: "right" },

  // ── Directory grid
  dirGrid:      { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  dirCard:      { width: "47%", backgroundColor: C.white, borderRadius: 8, padding: "10 12", border: "1 solid #E8DCE6" },
  dirHeader:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 3 },
  dirBadge:     { width: 24, height: 14, borderRadius: 3, alignItems: "center", justifyContent: "center" },
  dirBadgeText: { fontSize: 7, fontFamily: "Helvetica-Bold", color: C.white },
  dirName:      { fontSize: 10, fontFamily: "Helvetica-Bold", color: C.dark },
  dirReach:     { fontSize: 8, color: C.muted },
  dirIssue:     { fontSize: 8, color: C.red, marginTop: 4 },

  // ── Issues list
  issueItem:    { flexDirection: "row", alignItems: "flex-start", marginBottom: 8 },
  issueDot:     { width: 18, height: 18, borderRadius: 9, backgroundColor: C.pink, alignItems: "center", justifyContent: "center", marginRight: 10, marginTop: 1, flexShrink: 0 },
  issueDotNum:  { fontSize: 8, fontFamily: "Helvetica-Bold", color: C.white },
  issueDir:     { fontSize: 9, color: C.gray },
  issueText:    { fontSize: 10, color: C.dark, lineHeight: 1.5, flex: 1 },

  // ── CTA band
  ctaBand:      { backgroundColor: C.dark, margin: "28 48 0 48", borderRadius: 12, padding: "24 28" },
  ctaTitle:     { fontSize: 16, fontFamily: "Helvetica-Bold", color: C.white, marginBottom: 6 },
  ctaSub:       { fontSize: 10, color: "#AAAACC", lineHeight: 1.5, marginBottom: 12 },
  ctaLink:      { fontSize: 12, fontFamily: "Helvetica-Bold", color: C.pink },

  // ── Footer
  footer:       { position: "absolute", bottom: 20, left: 48, right: 48, flexDirection: "row", justifyContent: "space-between" },
  footerText:   { fontSize: 8, color: C.muted },
})

interface DirResult {
  id: string; name: string; reach: string; listed: boolean | null
  score: number; issues: string[]; unverified?: boolean
}

interface ScanData {
  name: string; city: string; score: number; grade: string
  directories: Record<string, DirResult>
  topIssues: { directory: string; issue: string; critical: boolean }[]
  missedReach: string[]; googleData: Record<string, unknown> | null
  reportId: string; scannedAt: string
}

const DIR_ORDER = ["google", "justdial", "zomato", "swiggy", "magicpin", "sulekha", "dineout", "ai"]

export function RestaurantVisibilityReport({ data }: { data: ScanData }) {
  const gc        = GRADE_COLOR[data.grade] || C.pink
  const scanDate  = new Date(data.scannedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
  const dirs      = DIR_ORDER.map((id) => data.directories[id]).filter(Boolean)
  const gd        = data.googleData as Record<string, unknown> | null

  return (
    <Document title={`${data.name} — Retilo Visibility Report`} author="Retilo" subject="Restaurant Visibility Report">
      <Page size="A4" style={s.page}>

        {/* ── Cover band ────────────────────────────────────────────────────── */}
        <View style={s.coverBand}>
          <Text style={s.brandTag}>RETILO</Text>
          <Text style={s.brandName}>RESTAURANT VISIBILITY REPORT</Text>
          <Text style={s.coverTitle}>{data.name}</Text>
          <Text style={s.coverSub}>{data.city}</Text>

          <View style={s.scoreRow}>
            <View style={[s.scoreBox, { backgroundColor: gc }]}>
              <Text style={s.scoreNum}>{data.score}</Text>
              <Text style={s.scoreDenom}>/100</Text>
            </View>
            <View>
              <Text style={s.gradeLabel}>{data.grade} — {GRADE_LABEL[data.grade]}</Text>
              <Text style={s.gradeCaption}>Visibility score across 8 platforms</Text>
              <Text style={s.scanDate}>Scanned {scanDate}</Text>
            </View>
          </View>
        </View>

        {/* ── Google profile ─────────────────────────────────────────────────── */}
        {gd && (
          <View style={s.section}>
            <View style={s.sectionBar}>
              <View style={s.sectionAccent} />
              <Text style={s.sectionTitle}>Google Profile Health</Text>
            </View>
            <View style={s.divider} />
            {[
              ["Rating",          gd.rating ? `${gd.rating}★ (${Number(gd.reviewCount || 0).toLocaleString()} reviews)` : "No reviews yet"],
              ["Photos",          gd.photoCount ? `${gd.photoCount} uploaded` : "None — critical gap"],
              ["Website linked",  gd.hasWebsite ? "Yes ✓" : "Missing ✗"],
              ["Business hours",  gd.hasHours   ? "Set ✓"  : "Missing ✗"],
              ["Phone number",    gd.hasPhone   ? "Listed ✓" : "Missing ✗"],
              ["Profile score",   `${data.directories.google?.score || 0}/100`],
            ].map(([label, value], i) => (
              <View key={label} style={[s.tableRow, { backgroundColor: i % 2 === 0 ? C.white : C.light }]}>
                <Text style={s.tableLabel}>{label}</Text>
                <Text style={s.tableValue}>{String(value)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* ── Directory presence ─────────────────────────────────────────────── */}
        <View style={s.section}>
          <View style={s.sectionBar}>
            <View style={s.sectionAccent} />
            <Text style={s.sectionTitle}>Directory Presence</Text>
          </View>
          <View style={s.divider} />
          <View style={s.dirGrid}>
            {dirs.map((dir) => {
              const statusColor = dir.listed === true ? C.green : dir.listed === false ? C.red : C.amber
              const statusLabel = dir.listed === true ? "Listed" : dir.listed === false ? "Missing" : "Unknown"
              return (
                <View key={dir.id} style={s.dirCard}>
                  <View style={s.dirHeader}>
                    <Text style={s.dirName}>{DIR_EMOJI[dir.id] || dir.id.toUpperCase()} · {dir.name}</Text>
                    <View style={[s.dirBadge, { backgroundColor: statusColor }]}>
                      <Text style={s.dirBadgeText}>{statusLabel}</Text>
                    </View>
                  </View>
                  <Text style={s.dirReach}>{dir.reach}</Text>
                  {dir.issues?.[0] && <Text style={s.dirIssue}>→ {dir.issues[0]}</Text>}
                </View>
              )
            })}
          </View>
        </View>

        {/* ── Priority fixes ─────────────────────────────────────────────────── */}
        {data.topIssues?.length > 0 && (
          <View style={s.section}>
            <View style={s.sectionBar}>
              <View style={s.sectionAccent} />
              <Text style={s.sectionTitle}>Priority Actions</Text>
            </View>
            <View style={s.divider} />
            {data.topIssues.slice(0, 6).map((item, i) => (
              <View key={i} style={s.issueItem}>
                <View style={s.issueDot}><Text style={s.issueDotNum}>{i + 1}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.issueDir}>[{item.directory}]</Text>
                  <Text style={s.issueText}>{item.issue}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* ── CTA ────────────────────────────────────────────────────────────── */}
        <View style={s.ctaBand}>
          <Text style={s.ctaTitle}>Fix all of this with Retilo</Text>
          <Text style={s.ctaSub}>
            Automated listing updates · AI review replies · Swiggy rank tracking · Missed call recovery
          </Text>
          <Text style={s.ctaLink}>retilo.io/signup</Text>
        </View>

        {/* ── Footer ─────────────────────────────────────────────────────────── */}
        <View style={s.footer} fixed>
          <Text style={s.footerText}>Generated by Retilo · retilo.io</Text>
          <Text style={s.footerText}>Report ID: {data.reportId}</Text>
        </View>

      </Page>
    </Document>
  )
}
