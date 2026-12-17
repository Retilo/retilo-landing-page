"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Zap, Trash2, ExternalLink, Loader2, ChevronRight, Send } from "lucide-react"

interface PostMeta { slug: string; title: string; date: string; readTime: string; category: string; words: number }
interface LogLine  { type: "log" | "error" | "done"; message: string }

const KEY_STORAGE = "retilo_blog_admin_key"

export default function BlogAdminPage() {
  const [adminKey,  setAdminKey]  = useState("")
  const [authed,    setAuthed]    = useState(false)
  const [topic,     setTopic]     = useState("")
  const [running,   setRunning]   = useState(false)
  const [logs,      setLogs]      = useState<LogLine[]>([])
  const [posts,     setPosts]     = useState<PostMeta[]>([])
  const [deleting,  setDeleting]  = useState<string | null>(null)
  const logsEndRef = useRef<HTMLDivElement>(null)

  // restore key from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(KEY_STORAGE)
    if (saved) { setAdminKey(saved); checkAuth(saved) }
  }, [])

  useEffect(() => { logsEndRef.current?.scrollIntoView({ behavior: "smooth" }) }, [logs])

  async function checkAuth(key: string) {
    const res = await fetch("/api/admin/posts", { headers: { "x-admin-key": key } })
    if (res.ok) {
      localStorage.setItem(KEY_STORAGE, key)
      setAuthed(true)
      const data = await res.json()
      setPosts(data.posts ?? [])
    }
  }

  async function fetchPosts(key = adminKey) {
    const res = await fetch("/api/admin/posts", { headers: { "x-admin-key": key } })
    if (res.ok) { const data = await res.json(); setPosts(data.posts ?? []) }
  }

  async function generate() {
    setRunning(true)
    setLogs([])

    const res = await fetch("/api/admin/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: topic.trim() || undefined, adminKey }),
    })

    if (!res.ok || !res.body) {
      setLogs([{ type: "error", message: "Request failed" }])
      setRunning(false); return
    }

    const reader  = res.body.getReader()
    const decoder = new TextDecoder()
    let   buf     = ""

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })
      const events = buf.split("\n\n")
      buf = events.pop() ?? ""
      for (const ev of events) {
        const line = ev.replace(/^data: /, "").trim()
        if (!line) continue
        try {
          const parsed = JSON.parse(line)
          setLogs(prev => [...prev, { type: parsed.type, message: parsed.message }])
          if (parsed.type === "done") { await fetchPosts(); setTopic("") }
        } catch { /* ignore malformed */ }
      }
    }

    setRunning(false)
  }

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-card p-8">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            <span className="font-bold">Blog Admin</span>
          </div>
          <p className="text-sm text-muted-foreground">Enter your admin key to continue.</p>
          <input
            type="password"
            value={adminKey}
            onChange={e => setAdminKey(e.target.value)}
            onKeyDown={e => e.key === "Enter" && checkAuth(adminKey)}
            placeholder="Admin key"
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/30"
          />
          <button
            onClick={() => checkAuth(adminKey)}
            className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110"
          >
            Sign in
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-6 py-12">

        {/* Header */}
        <div className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
              <Zap className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Blog Studio</h1>
              <p className="text-xs text-muted-foreground">Claude writes. You publish.</p>
            </div>
          </div>
          <Link href="/blog" target="_blank" className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground">
            View blog <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        {/* Generator */}
        <div className="mb-8 rounded-2xl border border-border bg-card p-6">
          <p className="mb-1 text-sm font-semibold">Generate a post</p>
          <p className="mb-4 text-xs text-muted-foreground">
            Leave blank to auto-pick the next topic from the strategy list, or type anything.
          </p>

          <div className="flex gap-3">
            <input
              value={topic}
              onChange={e => setTopic(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !running && generate()}
              placeholder="e.g. How to increase Zomato rating fast (or leave blank)"
              disabled={running}
              className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50"
            />
            <button
              onClick={generate}
              disabled={running}
              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {running ? "Writing…" : "Generate"}
            </button>
          </div>

          {/* Live log */}
          {logs.length > 0 && (
            <div className="mt-4 rounded-xl bg-muted/50 p-4 font-mono text-xs space-y-1 max-h-48 overflow-y-auto">
              {logs.map((l, i) => (
                <div key={i} className={
                  l.type === "error" ? "text-red-500" :
                  l.type === "done"  ? "text-emerald-500 font-semibold" :
                  "text-muted-foreground"
                }>
                  {l.message}
                </div>
              ))}
              <div ref={logsEndRef} />
            </div>
          )}
        </div>

        {/* Posts list */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm font-semibold">Auto-generated posts <span className="text-muted-foreground font-normal">({posts.length})</span></p>
          </div>

          {posts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              No auto-generated posts yet. Hit Generate above.
            </div>
          ) : (
            <div className="space-y-3">
              {posts.map(post => (
                <div key={post.slug} className="flex items-center gap-4 rounded-xl border border-border bg-card px-5 py-4">
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium">{post.title}</p>
                    <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{post.date}</span>
                      <span>·</span>
                      <span>{post.readTime}</span>
                      <span>·</span>
                      <span>{post.words.toLocaleString()} words</span>
                      <span>·</span>
                      <span>{post.category}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/blog/${post.slug}`}
                      target="_blank"
                      className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-foreground/20"
                    >
                      Read <ChevronRight className="h-3 w-3" />
                    </Link>
                    <button
                      onClick={async () => {
                        setDeleting(post.slug)
                        await fetch("/api/admin/posts", {
                          method: "DELETE",
                          headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
                          body: JSON.stringify({ slug: post.slug }),
                        })
                        await fetchPosts()
                        setDeleting(null)
                      }}
                      disabled={deleting === post.slug}
                      className="rounded-lg border border-border p-1.5 text-muted-foreground hover:border-red-300 hover:text-red-500 disabled:opacity-40"
                    >
                      {deleting === post.slug ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
