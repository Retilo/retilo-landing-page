"use client"

import { useState } from "react"
import Script from "next/script"
import { Check, Nfc, QrCode, Package, Truck, ShieldCheck, Star, ChevronDown, ChevronUp, X, Camera, CalendarCheck } from "lucide-react"
import { Reveal } from "@/components/site/reveal"
import { cn } from "@/lib/utils"

declare global {
  interface Window { Razorpay: new (opts: Record<string, unknown>) => { open(): void; on(event: string, cb: (r: unknown) => void): void } }
}

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.retilo.io"

interface Product {
  sku: string
  name: string
  tagline: string
  price: number
  originalPrice: number | null
  badge: string | null
  description: string
  includes: string[]
  icon?: string        // nfc | qr | camera | bundle
  category?: string   // physical | service
}

// ── Order modal ───────────────────────────────────────────────────
function OrderModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const [qty, setQty]       = useState(1)
  const [form, setForm]     = useState({
    buyerName: "", buyerEmail: "", buyerPhone: "",
    restaurantName: "", restaurantCity: "", reviewUrl: "",
    deliveryAddress: "", deliveryCity: "", deliveryPincode: "",
  })
  const [step, setStep]       = useState<"form" | "done">("form")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]     = useState("")

  const total = product.price * qty

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async () => {
    const required = ["buyerName","buyerEmail","buyerPhone","restaurantName","restaurantCity","deliveryAddress","deliveryCity","deliveryPincode"]
    if (required.some(k => !form[k as keyof typeof form].trim())) {
      setError("Please fill all required fields"); return
    }
    setSubmitting(true); setError("")

    try {
      // 1. Create a Razorpay order server-side
      const rzpRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount:  total * 100,  // paise
          currency: "INR",
          receipt:  `shop_${product.sku}_${Date.now()}`,
          notes:   { restaurant: form.restaurantName, sku: product.sku },
        }),
      })
      const rzpOrder = await rzpRes.json()
      if (!rzpRes.ok) throw new Error(rzpOrder.error || "Could not create payment order")

      // 2. Open Razorpay checkout
      const options = {
        key:         process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount:      rzpOrder.amount,
        currency:    rzpOrder.currency,
        name:        "Retilo",
        description: product.name,
        order_id:    rzpOrder.order_id,
        prefill: {
          name:    form.buyerName,
          email:   form.buyerEmail,
          contact: form.buyerPhone,
        },
        theme: { color: "#7C3AED" },
        modal: {
          ondismiss: () => {
            setSubmitting(false)
          },
        },
        handler: async (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
          try {
            // 3. Verify HMAC signature
            const vRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            })
            if (!vRes.ok) throw new Error("Payment verification failed — contact us if money was deducted")

            // 4. Save order with payment proof
            const saveRes = await fetch(`${API}/v1/public/shop/order`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...form,
                productSku:        product.sku,
                quantity:          qty,
                razorpayOrderId:   response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
              }),
            })
            if (!saveRes.ok) throw new Error((await saveRes.json()).message || "Order save failed")
            setStep("done")
          } catch (e: unknown) {
            setError(e instanceof Error ? e.message : "Something went wrong. Try again.")
            setSubmitting(false)
          }
        },
      }

      const rzp = new window.Razorpay(options)
      rzp.on("payment.failed", (resp: unknown) => {
        const r = resp as { error?: { description?: string } }
        setError(r?.error?.description || "Payment failed — please try again")
        setSubmitting(false)
      })
      rzp.open()
      // submitting stays true while modal is open — ondismiss resets it
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.")
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl max-h-[92vh] overflow-y-auto">
        {step === "done" ? (
          <div className="flex flex-col items-center gap-4 p-10 text-center">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">
              {product.category === "service" ? "Booking received!" : "Order placed!"}
            </h3>
            <p className="text-gray-500 text-sm leading-relaxed">
              You'll get a confirmation at <strong>{form.buyerEmail}</strong>.<br />
              {product.category === "service"
                ? "We'll confirm your shoot slot within 24 hours."
                : `We'll ship your ${product.name} within 1-2 business days.`}
            </p>
            <button onClick={onClose} className="mt-2 px-6 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors">
              Done
            </button>
          </div>
        ) : (
          <div className="p-6 flex flex-col gap-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900">{product.name}</h3>
                <p className="text-sm text-gray-500 mt-0.5">{product.tagline}</p>
              </div>
              <button onClick={onClose} className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors flex-shrink-0 ml-3">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            {/* Qty */}
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-2 block">Quantity</label>
              <div className="flex items-center gap-3">
                <button onClick={() => setQty(q => Math.max(1, q-1))} className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center hover:bg-gray-50"><ChevronDown className="w-4 h-4" /></button>
                <span className="text-lg font-bold text-gray-900 w-8 text-center">{qty}</span>
                <button onClick={() => setQty(q => Math.min(50, q+1))} className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center hover:bg-gray-50"><ChevronUp className="w-4 h-4" /></button>
                <span className="ml-auto text-lg font-bold text-violet-600">₹{(total).toLocaleString("en-IN")}</span>
              </div>
            </div>

            {/* Restaurant info */}
            <div className="flex flex-col gap-3">
              <label className="text-xs font-semibold text-gray-500">Your restaurant</label>
              {[
                { k: "restaurantName",  ph: "Restaurant name *",        type: "text" },
                { k: "restaurantCity",  ph: "City *",                   type: "text" },
                { k: "reviewUrl",       ph: "Google Maps review URL (optional)", type: "url"  },
              ].map(f => (
                <input key={f.k} type={f.type} placeholder={f.ph} value={form[f.k as keyof typeof form]}
                  onChange={set(f.k)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-violet-400 placeholder-gray-400" />
              ))}
              <p className="text-xs text-gray-400">If you don't have a Google review URL yet, leave it blank — we'll help set it up.</p>
            </div>

            {/* Contact */}
            <div className="flex flex-col gap-3">
              <label className="text-xs font-semibold text-gray-500">Your contact</label>
              {[
                { k: "buyerName",  ph: "Your name *",    type: "text" },
                { k: "buyerEmail", ph: "Email *",         type: "email" },
                { k: "buyerPhone", ph: "Phone number *",  type: "tel"  },
              ].map(f => (
                <input key={f.k} type={f.type} placeholder={f.ph} value={form[f.k as keyof typeof form]}
                  onChange={set(f.k)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-violet-400 placeholder-gray-400" />
              ))}
            </div>

            {/* Delivery */}
            <div className="flex flex-col gap-3">
              <label className="text-xs font-semibold text-gray-500">Delivery address</label>
              {[
                { k: "deliveryAddress", ph: "Full address *", type: "text" },
                { k: "deliveryCity",    ph: "City *",          type: "text" },
                { k: "deliveryPincode", ph: "PIN code *",       type: "text" },
              ].map(f => (
                <input key={f.k} type={f.type} placeholder={f.ph} value={form[f.k as keyof typeof form]}
                  onChange={set(f.k)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-violet-400 placeholder-gray-400" />
              ))}
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <button onClick={handleSubmit} disabled={submitting}
              className={cn(
                "w-full py-3.5 rounded-2xl text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition-colors",
                product.category === "service" ? "bg-amber-500 hover:bg-amber-600" : "bg-violet-600 hover:bg-violet-700"
              )}>
              {product.category === "service" ? <CalendarCheck className="w-4 h-4" /> : <Package className="w-4 h-4" />}
              {submitting
                ? "Opening payment…"
                : product.category === "service"
                  ? `Pay & Book — ₹${total.toLocaleString("en-IN")}`
                  : `Pay & Order — ₹${total.toLocaleString("en-IN")}`}
            </button>
            <p className="text-center text-xs text-gray-400">
              Secure payment via Razorpay · UPI, cards, net banking accepted
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Product card ──────────────────────────────────────────────────
function ProductCard({ product, onOrder }: { product: Product; onOrder: () => void }) {
  return (
    <div className={cn(
      "relative flex flex-col rounded-3xl border border-gray-100 bg-white shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300",
      product.badge === "Best value" && "ring-2 ring-violet-500"
    )}>
      {product.badge && (
        <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full text-[11px] font-bold bg-violet-100 text-violet-700">
          {product.badge}
        </div>
      )}

      {/* Product icon */}
      <div className={cn(
        "h-48 flex items-center justify-center",
        product.category === "service"
          ? "bg-gradient-to-br from-amber-50 to-orange-50"
          : "bg-gradient-to-br from-violet-50 to-purple-50"
      )}>
        {product.icon === "camera" ? (
          <Camera className="w-20 h-20 text-amber-300" strokeWidth={1} />
        ) : product.icon === "qr" ? (
          <QrCode className="w-20 h-20 text-violet-300" strokeWidth={1} />
        ) : product.icon === "bundle" ? (
          <div className="flex gap-3">
            <Nfc className="w-14 h-14 text-violet-300" strokeWidth={1} />
            <QrCode className="w-14 h-14 text-violet-300" strokeWidth={1} />
          </div>
        ) : (
          <Nfc className="w-20 h-20 text-violet-300" strokeWidth={1} />
        )}
      </div>

      <div className="flex flex-col flex-1 p-6 gap-4">
        <div>
          <h3 className="text-base font-bold text-gray-900">{product.name}</h3>
          <p className="text-sm text-gray-500 mt-1">{product.tagline}</p>
        </div>

        <ul className="flex flex-col gap-1.5">
          {product.includes.map(item => (
            <li key={item} className="flex items-center gap-2 text-xs text-gray-600">
              <Check className="w-3.5 h-3.5 text-violet-500 flex-shrink-0" />
              {item}
            </li>
          ))}
        </ul>

        <div className="mt-auto">
          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-2xl font-black text-gray-900">₹{product.price}</span>
            {product.originalPrice && (
              <span className="text-sm text-gray-400 line-through">₹{product.originalPrice}</span>
            )}
          </div>
          <button
            onClick={onOrder}
            className={cn(
              "w-full py-3 rounded-2xl text-white text-sm font-semibold active:scale-95 transition-all flex items-center justify-center gap-2",
              product.category === "service"
                ? "bg-amber-500 hover:bg-amber-600"
                : "bg-violet-600 hover:bg-violet-700"
            )}
          >
            {product.category === "service" ? (
              <><CalendarCheck className="w-4 h-4" /> Book a shoot →</>
            ) : "Order now →"}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────
export function ShopClient({ products }: { products: Product[] }) {
  const [ordering, setOrdering] = useState<Product | null>(null)

  return (
    <>
    <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
    <main className="min-h-screen bg-white">
      {/* Hero */}
      <section className="pt-32 pb-16 px-4 text-center bg-gradient-to-b from-violet-50/60 to-white">
        <Reveal>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-100 text-violet-700 text-xs font-semibold mb-6">
            <Nfc className="w-3.5 h-3.5" />
            Pre-programmed · Ships pan-India
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tight leading-tight">
            NFC Cards & QR Standees<br />
            <span className="text-violet-600">for Google Reviews</span>
          </h1>
          <p className="mt-4 text-lg text-gray-500 max-w-xl mx-auto leading-relaxed">
            Customer taps their phone or scans the QR → AI writes their review → 1 tap to Google.
            Pre-programmed to your restaurant. Ships in 3-5 days.
          </p>
        </Reveal>

        {/* Trust signals */}
        <Reveal delay={0.1}>
          <div className="flex flex-wrap items-center justify-center gap-6 mt-8 text-sm text-gray-500">
            {[
              { icon: Truck,       text: "Free shipping above ₹499" },
              { icon: ShieldCheck, text: "Secure payment via Razorpay" },
              { icon: Star,        text: "Pre-programmed & tested" },
              { icon: Package,     text: "Ships in 3-5 days" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-1.5">
                <Icon className="w-4 h-4 text-violet-500" />
                {text}
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Products */}
      <section className="max-w-5xl mx-auto px-4 pb-24">
        <Reveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map(p => (
              <ProductCard key={p.sku} product={p} onOrder={() => setOrdering(p)} />
            ))}
          </div>
        </Reveal>

        {/* How it works */}
        <Reveal delay={0.1}>
          <div className="mt-20 text-center">
            <h2 className="text-2xl font-black text-gray-900 mb-10">How it works</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              {[
                { n: "1", title: "Order online",          desc: "Choose product, fill delivery details. Pay on delivery." },
                { n: "2", title: "We program & ship",     desc: "We program your NFC card with your review URL and ship in 1-2 days." },
                { n: "3", title: "Place in restaurant",   desc: "Put the card on the billing counter or table standee on each table." },
                { n: "4", title: "Reviews roll in",       desc: "Customers tap → AI drafts their review → 1-tap to Google." },
              ].map(s => (
                <div key={s.n} className="flex flex-col items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-violet-100 text-violet-700 font-black text-lg flex items-center justify-center">
                    {s.n}
                  </div>
                  <h3 className="text-sm font-bold text-gray-900">{s.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        {/* FAQ */}
        <Reveal delay={0.1}>
          <div className="mt-20 max-w-2xl mx-auto">
            <h2 className="text-2xl font-black text-gray-900 mb-8 text-center">Common questions</h2>
            {[
              { q: "Do I need a Retilo account?", a: "No. The NFC card works as a standalone product. We set up a free review page for you. Optionally, sign up to see analytics and AI-generated replies to your reviews." },
              { q: "What if I don't have a Google Maps listing?", a: "Leave the Google review URL blank in the order form. We'll help set up your Google Business Profile as part of onboarding." },
              { q: "Which phones does the NFC card work with?", a: "All Android phones and iPhone 7 or newer. The customer just taps — no app download." },
              { q: "What is the return policy?", a: "If the card doesn't work on delivery, we'll replace it free. See our refund policy at retilo.io/refund." },
              { q: "Can I order for multiple locations?", a: "Yes — place separate orders for each location, or contact us for bulk pricing (10+ cards)." },
            ].map(({ q, a }) => (
              <details key={q} className="border-b border-gray-100 py-4 group">
                <summary className="text-sm font-semibold text-gray-900 cursor-pointer list-none flex justify-between items-center">
                  {q}
                  <ChevronDown className="w-4 h-4 text-gray-400 group-open:rotate-180 transition-transform" />
                </summary>
                <p className="mt-3 text-sm text-gray-500 leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Order modal */}
      {ordering && <OrderModal product={ordering} onClose={() => setOrdering(null)} />}
    </main>
    </>
  )
}
