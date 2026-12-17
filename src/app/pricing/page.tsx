import type { Metadata } from "next"

import { Pricing } from "@/app/_sections/pricing"
import { CTA } from "@/app/_sections/cta"
import { FAQ } from "@/app/_sections/faq"

export const metadata: Metadata = {
  title: "Pricing — Retilo",
  description:
    "Simple, credit-based pricing for AI-powered restaurant and retail operations. Free plan included. No card required.",
  openGraph: {
    title: "Pricing — Retilo",
    description: "Pay for AI actions, not seat licences. Free plan forever.",
    url: "https://retilo.io/pricing",
  },
}

export default function PricingPage() {
  return (
    <>
      <div className="pt-28">
        <Pricing />
      </div>
      <FAQ />
      <CTA />
    </>
  )
}
