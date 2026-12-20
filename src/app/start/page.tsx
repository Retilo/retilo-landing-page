import type { Metadata } from "next"
import StartClient from "./start-client"

export const metadata: Metadata = {
  title: "Get your Google review QR — Retilo",
  description: "Set up your free AI-powered Google review page in 60 seconds. No app, no complexity.",
}

export default function StartPage() {
  return <StartClient />
}
