import { NextRequest, NextResponse } from "next/server"
import fs from "fs"
import path from "path"

const BLOG_DIR = path.join(process.cwd(), "src/content/blog")

function auth(req: NextRequest) {
  return req.headers.get("x-admin-key") === process.env.BLOG_ADMIN_SECRET
}

export async function GET(req: NextRequest) {
  if (!auth(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  try {
    if (!fs.existsSync(BLOG_DIR)) return NextResponse.json({ posts: [] })
    const posts = fs.readdirSync(BLOG_DIR)
      .filter(f => f.endsWith(".json"))
      .map(f => {
        const data = JSON.parse(fs.readFileSync(path.join(BLOG_DIR, f), "utf-8"))
        const words = (data.contentMarkdown ?? "").split(/\s+/).length
        return { slug: data.slug, title: data.title, date: data.date, readTime: data.readTime, category: data.category, words }
      })
      .sort((a, b) => b.date.localeCompare(a.date))
    return NextResponse.json({ posts })
  } catch {
    return NextResponse.json({ posts: [] })
  }
}

export async function DELETE(req: NextRequest) {
  if (!auth(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { slug } = await req.json()
  if (!slug) return NextResponse.json({ error: "slug required" }, { status: 400 })
  const file = path.join(BLOG_DIR, `${slug}.json`)
  if (!fs.existsSync(file)) return NextResponse.json({ error: "not found" }, { status: 404 })
  fs.unlinkSync(file)
  return NextResponse.json({ deleted: true })
}
