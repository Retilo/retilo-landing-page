import { NextRequest } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import fs from "fs"
import path from "path"

const BLOG_DIR = path.join(process.cwd(), "src/content/blog")

const CATEGORY_MAP: Record<string, { label: string; color: string }> = {
  AI:         { label: "AI Tools",   color: "bg-violet-500/10 text-violet-700" },
  Marketing:  { label: "Marketing",  color: "bg-blue-500/10 text-blue-700" },
  Reviews:    { label: "Reputation", color: "bg-yellow-500/10 text-yellow-700" },
  SEO:        { label: "SEO",        color: "bg-emerald-500/10 text-emerald-700" },
  Operations: { label: "Operations", color: "bg-orange-500/10 text-orange-700" },
  Growth:     { label: "Growth",     color: "bg-pink-500/10 text-pink-700" },
}

const TOPIC_SEEDS = [
  "Best AI tools for restaurant management in India 2025",
  "How to automate restaurant marketing in India",
  "AI phone receptionist for restaurants India",
  "Best WhatsApp marketing tools for restaurants India 2025",
  "How to increase Swiggy and Zomato ratings fast",
  "How to get more Google reviews for your restaurant in India",
  "How to handle negative reviews on Zomato and Swiggy",
  "Why your restaurant is not showing on Google Maps",
  "How to increase restaurant footfall without spending on ads",
  "Local SEO for restaurants India — the 2025 playbook",
  "How to grow a restaurant business in India without a big budget",
  "Restaurant marketing ideas that actually work in India",
  "Demand forecasting for restaurants India",
  "How to build a loyal customer base for your restaurant",
  "How to respond to Google reviews for restaurants (examples + templates)",
  "Swiggy vs Zomato — which is better for restaurant owners in India?",
  "How to set up Google Business Profile for restaurant India",
  "Restaurant Instagram marketing guide India 2025",
  "Food delivery aggregator fees India — how to reduce dependency",
  "How to use AI to manage customer reviews automatically",
]

function existingSlugs(): Set<string> {
  const jsxFile = path.join(process.cwd(), "src/lib/blog.tsx")
  const jsxContent = fs.existsSync(jsxFile) ? fs.readFileSync(jsxFile, "utf-8") : ""
  const jsxSlugs = [...jsxContent.matchAll(/slug:\s*["']([^"']+)["']/g)].map(m => m[1])
  const jsonSlugs = fs.existsSync(BLOG_DIR)
    ? fs.readdirSync(BLOG_DIR).filter(f => f.endsWith(".json")).map(f => f.replace(".json", ""))
    : []
  return new Set([...jsxSlugs, ...jsonSlugs])
}

function titleToSlug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim()
    .replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80)
}

function pickAutoTopic(): string | null {
  const used = existingSlugs()
  for (const t of TOPIC_SEEDS) {
    if (!used.has(titleToSlug(t))) return t
  }
  return null
}

function send(controller: ReadableStreamDefaultController, data: object) {
  const line = `data: ${JSON.stringify(data)}\n\n`
  controller.enqueue(new TextEncoder().encode(line))
}

export async function POST(req: NextRequest) {
  const { topic, adminKey } = await req.json()

  if (adminKey !== process.env.BLOG_ADMIN_SECRET) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 })
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const resolvedTopic = topic?.trim() || pickAutoTopic()

        if (!resolvedTopic) {
          send(controller, { type: "error", message: "All seed topics have been covered. Enter a custom topic." })
          controller.close(); return
        }

        send(controller, { type: "log", message: `📌 Topic: ${resolvedTopic}` })
        send(controller, { type: "log", message: "🔍 Researching — asking Claude to think through the topic..." })

        const researchResp = await client.messages.create({
          model: "claude-opus-4-8",
          max_tokens: 2000,
          messages: [{
            role: "user",
            content: `You are a senior content strategist for Retilo, an AI platform for Indian restaurants and retail businesses.

Research this blog topic thoroughly: "${resolvedTopic}"

Think about:
1. What specific pain points do Indian restaurant/retail owners have around this topic?
2. What are the most common mistakes they make?
3. What practical steps actually work in the Indian context (Swiggy, Zomato, Google Maps India, WhatsApp Business API)?
4. What data points or examples would make this article credible?
5. What long-tail keywords should this article naturally include?
6. How does Retilo solve this problem? (Retilo features: AI voice calls in Hindi+English, WhatsApp/email campaigns, GMB review management, demand forecasting, Swiggy/Zomato intelligence, location intelligence, GEO-SEO scanning)

Return a research brief — structured key insights, not prose.`,
          }],
        })

        const researchBrief = researchResp.content[0].type === "text" ? researchResp.content[0].text : ""
        send(controller, { type: "log", message: "✅ Research done. Writing post..." })

        const writeResp = await client.messages.create({
          model: "claude-opus-4-8",
          max_tokens: 6000,
          messages: [{
            role: "user",
            content: `You are a practitioner-turned-writer for Retilo — you've run restaurants in Hyderabad and now write content for restaurant and retail owners across India. Your writing is direct, specific to India, and actionable.

RESEARCH BRIEF:
${researchBrief}

Write a complete, publish-ready blog post. Requirements:
- 1,400–1,800 words
- 5–7 H2 sections with practical numbered steps
- Opening: a vivid scenario an Indian restaurant owner recognises immediately
- Use Indian context: ₹ pricing, Swiggy/Zomato/JustDial, cities like Hyderabad/Mumbai/Bengaluru
- 2–3 specific stats or data points for credibility
- Mention Retilo naturally in 1–2 places (not promotional — just factual)
- Closing: strong summary + single action step
- Tone: confident peer-to-peer, like a WhatsApp message from someone who runs 5 restaurants

OUTPUT FORMAT — valid JSON only, no markdown wrapper:
{
  "title": "exact H1 title targeting the keyword",
  "slug": "url-slug-max-70-chars",
  "description": "150-160 char meta description with keyword",
  "category": "one of: AI | Marketing | Reviews | SEO | Operations | Growth",
  "contentMarkdown": "full blog post in markdown — ## for H2, ### for H3, **bold**, bullet lists, numbered lists"
}`,
          }],
        })

        send(controller, { type: "log", message: "✅ Post written. Saving..." })

        let raw = writeResp.content[0].type === "text" ? writeResp.content[0].text.trim() : ""
        if (raw.startsWith("```")) raw = raw.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim()

        let parsed: any
        try {
          parsed = JSON.parse(raw)
        } catch {
          send(controller, { type: "error", message: "Claude returned invalid JSON. Try again." })
          controller.close(); return
        }

        const catInfo = CATEGORY_MAP[parsed.category] ?? CATEGORY_MAP["Growth"]
        const today = new Date().toISOString().split("T")[0]
        const wordCount = parsed.contentMarkdown?.split(/\s+/).length ?? 0
        const readTime = `${Math.max(4, Math.round(wordCount / 200))} min read`

        let slug = parsed.slug || titleToSlug(parsed.title)
        if (existingSlugs().has(slug)) slug = `${slug}-${today}`

        const post = {
          slug,
          title:           parsed.title,
          description:     parsed.description,
          date:            today,
          readTime,
          category:        catInfo.label,
          categoryColor:   catInfo.color,
          contentMarkdown: parsed.contentMarkdown,
        }

        if (!fs.existsSync(BLOG_DIR)) fs.mkdirSync(BLOG_DIR, { recursive: true })
        fs.writeFileSync(path.join(BLOG_DIR, `${slug}.json`), JSON.stringify(post, null, 2))

        send(controller, {
          type: "done",
          message: `🎉 Published! /blog/${slug}`,
          post: { slug, title: post.title, date: post.date, readTime, category: post.category, words: wordCount },
        })
      } catch (err: any) {
        send(controller, { type: "error", message: err.message ?? "Unknown error" })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  })
}
