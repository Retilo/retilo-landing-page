/**
 * Retilo Blog Generator
 *
 * Usage:
 *   node scripts/generate-blog.mjs                      # auto-picks next topic
 *   node scripts/generate-blog.mjs "custom topic here"  # write specific topic
 *
 * Env required:
 *   ANTHROPIC_API_KEY
 */

import Anthropic from "@anthropic-ai/sdk"
import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT      = path.join(__dirname, "..")
const BLOG_DIR  = path.join(ROOT, "src/content/blog")

// ── Topic seed list ────────────────────────────────────────────────────────────
// Ordered by buyer intent (bottom-of-funnel first = highest conversion).
// Each topic targets a real keyword Indian restaurant/retail owners search.
const TOPIC_SEEDS = [
  // Bottom of funnel — people actively looking for tools
  "Best AI tools for restaurant management in India 2025",
  "How to automate restaurant marketing in India",
  "AI phone receptionist for restaurants India — does it actually work?",
  "Best WhatsApp marketing tools for restaurants India 2025",
  "How to increase Swiggy and Zomato ratings fast",
  "Restaurant CRM India — why you need one and how to pick",

  // Problem-aware — high search volume, strong intent
  "How to get more Google reviews for your restaurant in India",
  "How to handle negative reviews on Zomato and Swiggy",
  "Why your restaurant is not showing on Google Maps — and how to fix it",
  "How to increase restaurant footfall without spending on ads",
  "WhatsApp marketing for restaurants — complete guide India",
  "How to rank higher on Google Maps for restaurants India 2025",

  // Awareness — wider audience, strong brand building
  "Local SEO for restaurants India — the 2025 playbook",
  "How to grow a restaurant business in India without a big budget",
  "Restaurant marketing ideas that actually work in India",
  "How to use AI to manage customer reviews automatically",
  "Demand forecasting for restaurants India — using data to never waste food",
  "How to build a loyal customer base for your restaurant",
  "Table booking systems for Indian restaurants — comparison",
  "How to get more repeat customers at your restaurant India",

  // Long-tail — lower volume but very targeted
  "How to respond to Google reviews for restaurants (examples + templates)",
  "Swiggy vs Zomato — which is better for restaurant owners in India?",
  "How to set up Google Business Profile for restaurant India",
  "Restaurant Instagram marketing guide India 2025",
  "How to train staff to ask for reviews without being pushy",
  "Food delivery aggregator fees India — how to reduce dependency",
]

// ── Category mapping ───────────────────────────────────────────────────────────
const CATEGORY_MAP = {
  "AI":           { label: "AI Tools",    color: "bg-violet-500/10 text-violet-700" },
  "Marketing":    { label: "Marketing",   color: "bg-blue-500/10 text-blue-700" },
  "Reviews":      { label: "Reputation",  color: "bg-yellow-500/10 text-yellow-700" },
  "SEO":          { label: "SEO",         color: "bg-emerald-500/10 text-emerald-700" },
  "Operations":   { label: "Operations",  color: "bg-orange-500/10 text-orange-700" },
  "Growth":       { label: "Growth",      color: "bg-pink-500/10 text-pink-700" },
}

function existingSlugs() {
  const jsxFile = path.join(ROOT, "src/lib/blog.tsx")
  const jsxContent = fs.existsSync(jsxFile) ? fs.readFileSync(jsxFile, "utf-8") : ""
  const jsxSlugs = [...jsxContent.matchAll(/slug:\s*["']([^"']+)["']/g)].map(m => m[1])

  const jsonSlugs = fs.existsSync(BLOG_DIR)
    ? fs.readdirSync(BLOG_DIR).filter(f => f.endsWith(".json")).map(f => f.replace(".json", ""))
    : []

  return new Set([...jsxSlugs, ...jsonSlugs])
}

function titleToSlug(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80)
}

function pickTopic(customTopic) {
  if (customTopic) return customTopic

  const used = existingSlugs()
  for (const topic of TOPIC_SEEDS) {
    const slug = titleToSlug(topic)
    if (!used.has(slug)) return topic
  }

  // All seeds used — Claude picks a fresh one
  return null
}

function estimateReadTime(text) {
  const words = text.split(/\s+/).length
  const minutes = Math.round(words / 200)
  return `${Math.max(4, minutes)} min read`
}

// ── Main ───────────────────────────────────────────────────────────────────────
async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("❌  ANTHROPIC_API_KEY is not set")
    process.exit(1)
  }

  const client = new Anthropic()
  const customTopic = process.argv[2] || null
  const topic = pickTopic(customTopic)

  console.log(`\n📌 Topic: ${topic ?? "(asking Claude to pick one)"}\n`)

  // ── Step 1: Research + planning (web search if available) ─────────────────
  console.log("🔍 Researching topic...")

  const researchPrompt = topic
    ? `You are a senior content strategist for Retilo, an AI platform for Indian restaurants and retail businesses.

Research this blog topic thoroughly:
"${topic}"

Think about:
1. What specific pain points do Indian restaurant/retail owners have around this topic?
2. What are the most common mistakes they make?
3. What practical steps actually work in the Indian context (Swiggy, Zomato, Google Maps India, Paytm, WhatsApp Business API, etc.)?
4. What data points, statistics, or examples would make this article credible?
5. What long-tail keywords should this article naturally include?
6. How does Retilo solve this problem? (Retilo features: AI voice calls in Hindi+English, WhatsApp/email campaigns, GMB review management, demand forecasting, Swiggy/Zomato intelligence, location intelligence, GEO-SEO scanning)

Return a research brief as structured text — not prose, just the key insights I'll use to write the blog.`
    : `You are a senior content strategist for Retilo, an AI platform for Indian restaurants and retail businesses.

Pick the BEST blog topic for us right now — one that:
- Has high search volume among Indian restaurant/retail owners
- We haven't covered yet (topics covered: Google reviews, AI receptionist, WhatsApp marketing basics)
- Aligns with Retilo's features (AI voice, campaigns, GMB, demand forecasting, Swiggy intelligence, GEO-SEO)
- Has strong conversion potential (reader is likely to sign up for Retilo)

Give me:
1. The exact title for the post
2. Target keyword
3. Research brief with key insights, data points, practical steps

Return as structured text.`

  const researchResp = await client.messages.create({
    model: "claude-opus-4-8",
    max_tokens: 2000,
    messages: [{ role: "user", content: researchPrompt }],
  })

  const researchBrief = researchResp.content[0].text
  console.log("✅ Research complete\n")

  // ── Step 2: Write the full blog post ──────────────────────────────────────
  console.log("✍️  Writing blog post...")

  const writingPrompt = `You are a practitioner-turned-writer for Retilo — you've run restaurants in Hyderabad and now write content for restaurant and retail owners across India. Your writing is direct, specific to India, and actionable. No generic advice.

RESEARCH BRIEF:
${researchBrief}

Write a complete, publish-ready blog post. Requirements:

CONTENT:
- 1,400–1,800 words
- 5–7 H2 sections with practical, numbered steps where relevant
- Opening: a vivid, specific scenario that the reader immediately recognises (name an Indian city, a real platform like Swiggy/Zomato/Google Maps)
- Use Indian context throughout: pricing in ₹, platforms like Swiggy/Zomato/JustDial, cities like Hyderabad/Mumbai/Bengaluru, WhatsApp as primary channel
- 2–3 specific data points or stats to build credibility (can be realistic estimates if exact data unavailable)
- Mention Retilo naturally in 1–2 places (not promotional, just factual: "tools like Retilo automate this")
- Closing: strong summary + action step
- Tone: confident peer-to-peer, not corporate. Like a WhatsApp message from a friend who runs 5 restaurants.

SEO:
- Target keyword used naturally in title, first paragraph, 2–3 H2s, and conclusion
- No keyword stuffing
- Scannable: short paragraphs (2–4 lines max), use bullet points and numbered lists

OUTPUT FORMAT — return valid JSON only, no markdown wrapper:
{
  "title": "exact H1 title targeting the keyword",
  "slug": "url-slug-max-70-chars",
  "description": "150-160 char meta description with keyword",
  "category": "one of: AI | Marketing | Reviews | SEO | Operations | Growth",
  "contentMarkdown": "full blog post in markdown — use ## for H2, ### for H3, **bold**, bullet lists, numbered lists"
}`

  const writeResp = await client.messages.create({
    model: "claude-opus-4-8",
    max_tokens: 6000,
    messages: [{ role: "user", content: writingPrompt }],
  })

  let raw = writeResp.content[0].text.trim()

  // Strip markdown code fences if Claude wrapped it
  if (raw.startsWith("```")) {
    raw = raw.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim()
  }

  let post
  try {
    post = JSON.parse(raw)
  } catch (err) {
    console.error("❌  Failed to parse JSON response from Claude:")
    console.error(raw.slice(0, 500))
    process.exit(1)
  }

  // ── Step 3: Enrich + save ─────────────────────────────────────────────────
  const categoryInfo = CATEGORY_MAP[post.category] ?? CATEGORY_MAP["Growth"]
  const today = new Date().toISOString().split("T")[0]
  const readTime = estimateReadTime(post.contentMarkdown)

  const finalPost = {
    slug:            post.slug || titleToSlug(post.title),
    title:           post.title,
    description:     post.description,
    date:            today,
    readTime,
    category:        categoryInfo.label,
    categoryColor:   categoryInfo.color,
    contentMarkdown: post.contentMarkdown,
  }

  // Check for slug collision
  const used = existingSlugs()
  if (used.has(finalPost.slug)) {
    finalPost.slug = `${finalPost.slug}-${today}`
  }

  if (!fs.existsSync(BLOG_DIR)) fs.mkdirSync(BLOG_DIR, { recursive: true })

  const outPath = path.join(BLOG_DIR, `${finalPost.slug}.json`)
  fs.writeFileSync(outPath, JSON.stringify(finalPost, null, 2))

  console.log(`\n✅ Blog post saved!\n`)
  console.log(`   Title:    ${finalPost.title}`)
  console.log(`   Slug:     /blog/${finalPost.slug}`)
  console.log(`   Category: ${finalPost.category}`)
  console.log(`   Words:    ~${finalPost.contentMarkdown.split(/\s+/).length}`)
  console.log(`   File:     src/content/blog/${finalPost.slug}.json\n`)
}

main().catch((err) => {
  console.error("❌ Generator failed:", err.message)
  process.exit(1)
})
