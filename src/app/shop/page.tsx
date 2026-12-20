import type { Metadata } from "next"
import { ShopClient } from "./shop-client"

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.retilo.io"

// Fallback products (used if API is unreachable at build/request time)
const FALLBACK_PRODUCTS = [
  {
    sku: "NFC-001", name: "Retilo NFC Review Card",
    tagline: "Tap to leave a Google review — no app needed",
    price: 299, originalPrice: null, badge: null, icon: "nfc", category: "physical",
    description: "A single programmable NFC tap card, pre-configured with your restaurant's Google review page. Customer taps their phone → review flow opens instantly. Works with all Android & iOS phones (iPhone 7+).",
    includes: ["1 NFC tap card", "Pre-programmed to your review URL", "Weatherproof PVC material", "Works without internet"],
  },
  {
    sku: "NFC-005", name: "NFC Review Cards (5-pack)",
    tagline: "Cover every table and counter",
    price: 1199, originalPrice: 1495, badge: "Save ₹300", icon: "nfc", category: "physical",
    description: "Five NFC tap cards, all pre-programmed to your review URL. Place on every table, the billing counter, and the entry.",
    includes: ["5 NFC tap cards", "Pre-programmed to your review URL", "Weatherproof PVC material", "Free reprogramming if URL changes"],
  },
  {
    sku: "STD-001", name: "Acrylic QR Review Standee",
    tagline: "Premium table standee with QR code",
    price: 499, originalPrice: null, badge: "Best for tables", icon: "qr", category: "physical",
    description: "A premium laser-cut acrylic standee with your restaurant's QR code printed and embedded.",
    includes: ["Custom-printed acrylic standee", "QR code embedded", "Stable anti-slip base", "Size: 8×10 cm"],
  },
  {
    sku: "BDL-001", name: "NFC + Standee Bundle",
    tagline: "Complete review station for your restaurant",
    price: 899, originalPrice: 1097, badge: "Best value", icon: "bundle", category: "physical",
    description: "2 NFC tap cards + 1 acrylic QR standee. The complete setup.",
    includes: ["2 NFC tap cards", "1 acrylic QR standee", "All pre-programmed to your URL", "Free Retilo review flow setup"],
  },
  {
    sku: "PHT-001", name: "Reels Content Shoot",
    tagline: "3 short-form videos, delivered in 48 hrs",
    price: 2499, originalPrice: null, badge: null, icon: "camera", category: "service",
    description: "A focused 60–90 min on-site shoot. We deliver 3 professionally edited short-form videos (Reels / Shorts ready).",
    includes: ["60–90 min on-site shoot", "3 edited short-form videos", "Delivered in 48 hours", "Colour graded & music-ready", "Perfect for Instagram & Google Business"],
  },
  {
    sku: "PHT-002", name: "Brand Photoshoot",
    tagline: "30+ edited photos for your restaurant brand",
    price: 3999, originalPrice: null, badge: "Most popular", icon: "camera", category: "service",
    description: "A 2-hour professional photoshoot covering your food, ambiance, team, and interiors.",
    includes: ["2-hour on-site session", "30+ professionally edited photos", "Food, ambiance & team shots", "High-res delivery via Google Drive", "Ready for GMB, Swiggy, Zomato, Instagram"],
  },
  {
    sku: "PHT-003", name: "Full Content Day",
    tagline: "5 Reels + 50 photos — your entire brand library",
    price: 8999, originalPrice: 11499, badge: "Best content value", icon: "camera", category: "service",
    description: "A half-day (4-hour) content production session — 5 edited Reels + 50+ edited photos + full GMB suite.",
    includes: ["4-hour on-site session", "5 edited short-form videos", "50+ edited photos", "Full GMB photo suite", "Delivered in 72 hours", "Content calendar suggestions"],
  },
  {
    sku: "BDL-002", name: "NFC Pack + Reels Shoot",
    tagline: "Hardware + content — launch-ready from day one",
    price: 5999, originalPrice: 7498, badge: "Launch bundle", icon: "bundle", category: "physical",
    description: "5 pre-programmed NFC review cards + a professional Reels content shoot. Everything to launch your review strategy.",
    includes: ["5 NFC review tap cards (pre-programmed)", "1 Reels content shoot (3 edited videos)", "Free Retilo review flow setup", "Shipped + shot within 7 days"],
  },
]

type Product = typeof FALLBACK_PRODUCTS[0]

async function getProducts(): Promise<Product[]> {
  try {
    const res = await fetch(`${API}/v1/public/shop/products`, {
      next: { revalidate: 300 }, // revalidate every 5 min — picks up pricing changes
    })
    if (!res.ok) return FALLBACK_PRODUCTS
    const json = await res.json()
    // Map DB snake_case to camelCase for client
    return (json.data as Array<Record<string, unknown>>).map((p) => ({
      sku:           p.sku as string,
      name:          p.name as string,
      tagline:       p.tagline as string,
      description:   p.description as string,
      price:         Math.round((p.price_paise as number) / 100),
      originalPrice: p.original_price_paise ? Math.round((p.original_price_paise as number) / 100) : null,
      badge:         (p.badge as string | null) ?? null,
      icon:          (p.icon as string) ?? "nfc",
      category:      (p.category as string) ?? "physical",
      includes:      (p.includes as string[]) ?? [],
    }))
  } catch {
    return FALLBACK_PRODUCTS
  }
}

export const metadata: Metadata = {
  title: "Shop — Retilo NFC Cards, QR Standees & Content Shoots",
  description:
    "Get custom NFC tap cards, QR standees, and professional restaurant content shoots. Customer taps → AI crafts their review → posts to Google. Ships pan-India in 3-5 days.",
  openGraph: {
    title: "Retilo Shop — NFC Cards, QR Standees & Content Shoots",
    description: "Pre-programmed NFC tap cards + professional Reels shoots for restaurants across India.",
    url: "https://retilo.io/shop",
    images: [{ url: "https://retilo.io/og-shop.png", width: 1200, height: 630 }],
  },
  keywords: [
    "NFC card Google review", "QR standee restaurant", "review collection India",
    "restaurant reels shoot", "restaurant content photography India",
    "NFC tap review card", "Google review NFC",
  ],
}

function buildJsonLd(products: Product[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        "name": "Retilo Shop — NFC Cards, QR Standees & Content Shoots",
        "url": "https://retilo.io/shop",
        "numberOfItems": products.length,
        "itemListElement": products.map((p, i) => ({
          "@type": "ListItem",
          "position": i + 1,
          "item": {
            "@type": p.category === "service" ? "Service" : "Product",
            "@id": `https://retilo.io/shop#${p.sku}`,
            "sku": p.sku,
            "name": p.name,
            "description": p.description,
            "brand": { "@type": "Brand", "name": "Retilo" },
            "url": "https://retilo.io/shop",
            "offers": {
              "@type": "Offer",
              "priceCurrency": "INR",
              "price": p.price,
              "availability": "https://schema.org/InStock",
              "condition": "https://schema.org/NewCondition",
              "seller": { "@type": "Organization", "name": "Retilo" },
              ...(p.category === "physical" ? {
                "shippingDetails": {
                  "@type": "OfferShippingDetails",
                  "shippingRate": { "@type": "MonetaryAmount", "value": "0", "currency": "INR" },
                  "deliveryTime": {
                    "@type": "ShippingDeliveryTime",
                    "handlingTime": { "@type": "QuantitativeValue", "minValue": 1, "maxValue": 2, "unitCode": "DAY" },
                    "transitTime": { "@type": "QuantitativeValue", "minValue": 2, "maxValue": 5, "unitCode": "DAY" },
                  },
                },
              } : {}),
            },
          },
        })),
      },
    ],
  }
}

export default async function ShopPage() {
  const products = await getProducts()
  const jsonLd   = buildJsonLd(products)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ShopClient products={products} />
    </>
  )
}
