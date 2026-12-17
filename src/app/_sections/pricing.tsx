"use client"

import { useState } from "react"
import { Check, Zap } from "lucide-react"
import posthog from "posthog-js"

import { siteConfig } from "@/config/site"
import { cn } from "@/lib/utils"
import { Reveal } from "@/components/site/reveal"

const tiers = [
  {
    name: "Free",
    price: "₹0",
    period: "forever",
    credits: 500,
    description: "Try every AI feature risk-free. No card needed.",
    highlight: false,
    cta: "Get started free",
    href: siteConfig.appRegisterUrl,
    features: [
      "500 AI credits / month",
      "1 location",
      "AI review replies",
      "GMB posts & photos",
      "Business health scan",
      "Community support",
    ],
  },
  {
    name: "Starter",
    price: "₹1,999",
    period: "/month",
    credits: 5000,
    description: "For single-outlet owners ready to run on autopilot.",
    highlight: false,
    cta: "Start free trial",
    href: siteConfig.appRegisterUrl,
    features: [
      "5,000 AI credits / month",
      "Up to 3 locations",
      "AI voice calls (outbound)",
      "WhatsApp & email campaigns",
      "GEO + SEO visibility scan",
      "Demand signals & forecasting",
      "Mobile app (iOS & Android)",
    ],
  },
  {
    name: "Growth",
    price: "₹4,999",
    period: "/month",
    credits: 15000,
    description: "For growing chains automating the full customer journey.",
    highlight: true,
    cta: "Start free trial",
    href: siteConfig.appRegisterUrl,
    features: [
      "15,000 AI credits / month",
      "Up to 10 locations",
      "Everything in Starter",
      "AI business reports",
      "Location intelligence & competitor map",
      "Swiggy & Zomato intelligence",
      "Priority support",
    ],
  },
  {
    name: "Scale",
    price: "₹9,999",
    period: "/month",
    credits: 40000,
    description: "For regional brands that need enterprise-grade muscle.",
    highlight: false,
    cta: "Talk to us",
    href: `mailto:${siteConfig.inquiryEmail}`,
    features: [
      "40,000 AI credits / month",
      "Unlimited locations",
      "Everything in Growth",
      "API access",
      "Multi-branch dashboard",
      "Dedicated onboarding",
      "Custom credit top-ups",
    ],
  },
]

const creditCosts = [
  { action: "AI voice call", credits: 50, icon: "📞" },
  { action: "Campaign send (per contact)", credits: 5, icon: "📢" },
  { action: "Business report", credits: 100, icon: "📊" },
  { action: "GEO-SEO scan", credits: 30, icon: "🔍" },
  { action: "GMB review reply", credits: 10, icon: "⭐" },
  { action: "Location intelligence", credits: 80, icon: "📍" },
]

export function Pricing() {
  const [annual, setAnnual] = useState(false)

  const displayPrice = (price: string) => {
    if (price === "₹0" || !annual) return price
    const num = parseInt(price.replace(/[^\d]/g, ""), 10)
    const discounted = Math.round((num * 0.8) / 100) * 100
    return `₹${discounted.toLocaleString("en-IN")}`
  }

  return (
    <section id="pricing" className="relative scroll-mt-24 py-24">
      <div className="absolute inset-x-0 top-1/3 -z-10 h-[500px] -translate-y-1/2 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,hsl(262_88%_66%/0.07),transparent_70%)]" />

      <div className="mx-auto max-w-6xl px-6">

        {/* Header */}
        <Reveal>
          <p className="text-center text-sm font-semibold uppercase tracking-widest text-primary">Pricing</p>
          <h2 className="mt-3 text-center text-3xl font-bold tracking-tight sm:text-5xl">
            Pay for AI actions,<br className="hidden sm:block" /> not seat licences.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-base text-muted-foreground">
            Every feature runs on credits. Use what you need. Top up anytime.
            Free plan included — no card required.
          </p>
        </Reveal>

        {/* Annual toggle */}
        <Reveal delay={0.05}>
          <div className="mt-8 flex items-center justify-center gap-3">
            <span className={cn("text-sm", !annual && "font-semibold text-foreground", annual && "text-muted-foreground")}>Monthly</span>
            <button
              onClick={() => setAnnual(!annual)}
              className={cn(
                "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                annual ? "bg-primary" : "bg-muted"
              )}
            >
              <span className={cn("inline-block h-4 w-4 rounded-full bg-white shadow transition-transform", annual ? "translate-x-6" : "translate-x-1")} />
            </button>
            <span className={cn("text-sm", annual && "font-semibold text-foreground", !annual && "text-muted-foreground")}>
              Annual
              <span className="ml-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-500">SAVE 20%</span>
            </span>
          </div>
        </Reveal>

        {/* Tier cards */}
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {tiers.map((tier, i) => (
            <Reveal key={tier.name} delay={i * 0.07}>
              <div className={cn(
                "glass-card relative flex h-full flex-col p-6",
                tier.highlight && "border-primary/50 bg-primary/5 ring-1 ring-primary/30"
              )}>
                {tier.highlight && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-foreground whitespace-nowrap">
                    Most popular
                  </span>
                )}

                <div>
                  <h3 className="text-base font-bold">{tier.name}</h3>
                  <div className="mt-2 flex items-end gap-1">
                    <span className="text-3xl font-bold tracking-tight">{displayPrice(tier.price)}</span>
                    <span className="mb-0.5 text-xs text-muted-foreground">{tier.period}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <Zap className="h-3 w-3 text-primary" />
                    <span className="text-xs font-semibold text-primary">{tier.credits.toLocaleString()} credits / mo</span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{tier.description}</p>
                </div>

                <ul className="mt-6 flex-1 space-y-2.5">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <a
                  href={tier.href}
                  onClick={() => posthog.capture("pricing_cta_clicked", { tier: tier.name, price: tier.price })}
                  className={cn(
                    "mt-6 inline-flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-all",
                    tier.highlight
                      ? "bg-primary text-primary-foreground hover:brightness-110 glow-purple-sm"
                      : "border border-border hover:border-foreground/25 hover:bg-secondary"
                  )}
                >
                  {tier.cta}
                </a>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Credit cost table */}
        <Reveal delay={0.2}>
          <div className="mt-16">
            <p className="text-center text-sm font-semibold uppercase tracking-widest text-primary mb-2">What costs what</p>
            <h3 className="text-center text-xl font-bold mb-8">Credits per AI action</h3>
            <div className="glass-card mx-auto max-w-2xl overflow-hidden">
              <div className="divide-y divide-border">
                {creditCosts.map((item) => (
                  <div key={item.action} className="flex items-center justify-between px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{item.icon}</span>
                      <span className="text-sm">{item.action}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Zap className="h-3 w-3 text-primary" />
                      <span className="text-sm font-bold">{item.credits}</span>
                      <span className="text-xs text-muted-foreground">credits</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t border-border bg-primary/5 px-6 py-3 text-center text-xs text-muted-foreground">
                Need more? Top up anytime from your dashboard — no plan change required.
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.3}>
          <p className="mt-10 text-center text-xs text-muted-foreground">
            All prices + GST · Annual billing saves 20% · Custom credits for hospital chains and retail franchises
          </p>
        </Reveal>
      </div>
    </section>
  )
}
