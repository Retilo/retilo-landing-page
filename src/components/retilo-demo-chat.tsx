"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Sparkles, X, Send } from "lucide-react"

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://api.retilo.com"

const STARTERS = [
  "Why did Spice Garden's Swiggy rank drop?",
  "Show me their unanswered reviews problem",
  "How much revenue are they losing from missed calls?",
]

function getSessionId(): string {
  if (typeof window === "undefined") return ""
  let id = localStorage.getItem("retilo_demo_session")
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem("retilo_demo_session", id)
  }
  return id
}

interface Message {
  id: string
  role: "user" | "ai"
  text: string
  streaming?: boolean
}

export function RetiloDemo() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [streaming, setStreaming] = useState(false)
  const [rateLimited, setRateLimited] = useState(false)
  const [activeTool, setActiveTool] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, activeTool])

  useEffect(() => {
    if (open) textareaRef.current?.focus()
  }, [open])

  const appendChunk = useCallback((chunk: string) => {
    setActiveTool(null)
    setMessages((prev) => {
      const last = prev[prev.length - 1]
      if (last?.role === "ai" && last.streaming) {
        return [...prev.slice(0, -1), { ...last, text: last.text + chunk }]
      }
      return prev
    })
  }, [])

  const send = useCallback(async (text: string) => {
    const msg = text.trim()
    if (!msg || streaming) return

    const sessionId = getSessionId()

    setMessages((prev) => [
      ...prev,
      { id: Date.now() + "-u", role: "user", text: msg },
      { id: Date.now() + "-ai", role: "ai", text: "", streaming: true },
    ])
    setInput("")
    setStreaming(true)

    try {
      const res = await fetch(`${BASE_URL}/v1/public/ai/demo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, sessionId }),
      })

      if (res.status === 429) {
        const data = await res.json().catch(() => ({}))
        setMessages((prev) => [
          ...prev.slice(0, -1),
          {
            id: Date.now() + "-limit",
            role: "ai",
            text: data.message ?? "You've used your free messages! Sign up to keep chatting.",
          },
        ])
        setRateLimited(true)
        setStreaming(false)
        return
      }

      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`)
      }

      const reader = res.body.getReader()
      readerRef.current = reader
      const decoder = new TextDecoder()
      let buffer = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n")
        buffer = lines.pop() ?? ""
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue
          try {
            const event = JSON.parse(line.slice(6))
            if (event.t === "chunk") appendChunk(event.v)
            if (event.t === "done") {
              setMessages((prev) => {
                const last = prev[prev.length - 1]
                if (last?.streaming) return [...prev.slice(0, -1), { ...last, streaming: false }]
                return prev
              })
              setStreaming(false)
            }
            if (event.t === "error") throw new Error(event.v)
          } catch {
            /* ignore parse errors on individual lines */
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong"
      setMessages((prev) => {
        const last = prev[prev.length - 1]
        if (last?.streaming) {
          return [...prev.slice(0, -1), { ...last, text: `Error: ${msg}`, streaming: false }]
        }
        return prev
      })
    } finally {
      setStreaming(false)
      readerRef.current = null
    }
  }, [streaming, appendChunk])

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      send(input)
    }
  }

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen((v) => !v)}
        title="Ask Retilo AI"
        style={{ background: "#e879a0" }}
        className="fixed bottom-6 right-6 z-50 w-13 h-13 rounded-full shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
        aria-label="Open Retilo AI demo chat"
      >
        {open ? (
          <X className="w-5 h-5 text-white" />
        ) : (
          <Sparkles className="w-5 h-5 text-white" />
        )}
      </button>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed bottom-24 right-6 z-50 w-[360px] h-[480px] flex flex-col rounded-2xl overflow-hidden shadow-2xl"
            style={{ background: "#111111", border: "1px solid #222222" }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-4 py-3 shrink-0"
              style={{ borderBottom: "1px solid #222222" }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center"
                  style={{ background: "#e879a0" }}
                >
                  <Sparkles className="w-3.5 h-3.5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{ color: "#f5f5f5" }}>
                    Retilo AI
                  </p>
                  <p className="text-xs" style={{ color: "#888888" }}>
                    Ask me anything about Retilo
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/5 transition-colors"
              >
                <X className="w-4 h-4" style={{ color: "#888888" }} />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center gap-3 pb-4">
                  <p className="text-xs text-center" style={{ color: "#888888" }}>
                    Try asking:
                  </p>
                  <div className="flex flex-col gap-2 w-full">
                    {STARTERS.map((s) => (
                      <button
                        key={s}
                        onClick={() => send(s)}
                        className="text-xs text-left px-3 py-2 rounded-xl transition-colors hover:opacity-80"
                        style={{
                          background: "#1a1a1a",
                          border: "1px solid #2a2a2a",
                          color: "#f5f5f5",
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {m.role === "ai" && (
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5"
                        style={{ background: "#e879a0", color: "#fff" }}
                      >
                        R
                      </div>
                    )}
                    <div
                      className="max-w-[78%] text-xs leading-relaxed rounded-xl px-3 py-2 whitespace-pre-wrap break-words"
                      style={
                        m.role === "user"
                          ? { background: "#e879a0", color: "#fff" }
                          : { background: "#1a1a1a", border: "1px solid #2a2a2a", color: "#f5f5f5" }
                      }
                    >
                      {m.text || (m.streaming ? "" : "…")}
                      {m.streaming && (
                        <span
                          className="inline-block w-0.5 h-3 ml-0.5 align-middle animate-pulse"
                          style={{ background: "#e879a0" }}
                        />
                      )}
                    </div>
                  </div>
                ))
              )}

              {rateLimited && (
                <div
                  className="text-xs text-center p-3 rounded-xl"
                  style={{ background: "#1a1a1a", border: "1px solid #333", color: "#888" }}
                >
                  <a
                    href="https://retilo.io/signup"
                    className="font-semibold underline"
                    style={{ color: "#e879a0" }}
                  >
                    Sign up free →
                  </a>{" "}
                  to keep chatting
                </div>
              )}
            </div>

            {/* Input */}
            <div
              className="shrink-0 p-3"
              style={{ borderTop: "1px solid #222222" }}
            >
              <div
                className="flex items-end gap-2 rounded-xl px-3 py-2"
                style={{ background: "#1a1a1a", border: "1px solid #2a2a2a" }}
              >
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  disabled={streaming || rateLimited}
                  placeholder="Ask anything about Retilo…"
                  rows={1}
                  className="flex-1 resize-none bg-transparent text-xs outline-none disabled:opacity-50"
                  style={{
                    color: "#f5f5f5",
                    maxHeight: "80px",
                    lineHeight: "1.5",
                    caretColor: "#e879a0",
                  }}
                />
                <button
                  onClick={() => send(input)}
                  disabled={!input.trim() || streaming || rateLimited}
                  className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center transition-opacity disabled:opacity-30"
                  style={{ background: "#e879a0" }}
                >
                  <Send className="w-3.5 h-3.5 text-white" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
