import { NextRequest, NextResponse } from "next/server"

const PLACES_KEY = process.env.GOOGLE_PLACES_API_KEY

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim()
  if (!q || q.length < 2) return NextResponse.json({ predictions: [] })

  if (!PLACES_KEY) {
    console.error("[places] GOOGLE_PLACES_API_KEY not set")
    return NextResponse.json({ predictions: [] })
  }

  const url =
    `https://maps.googleapis.com/maps/api/place/autocomplete/json` +
    `?input=${encodeURIComponent(q)}&types=establishment&key=${PLACES_KEY}`

  const res  = await fetch(url, { next: { revalidate: 0 } })
  const data = await res.json()

  if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
    console.error("[places] API error:", data.status, data.error_message)
    return NextResponse.json({ predictions: [] })
  }

  const predictions = (data.predictions || []).slice(0, 6).map((p: {
    place_id: string
    structured_formatting?: { main_text?: string; secondary_text?: string }
    description?: string
  }) => ({
    placeId: p.place_id,
    name:    p.structured_formatting?.main_text    || p.description || "",
    address: p.structured_formatting?.secondary_text || "",
  }))

  return NextResponse.json({ predictions })
}
