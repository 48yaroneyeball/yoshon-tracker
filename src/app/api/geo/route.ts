import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function clientIp(header: string | null): string | null {
  const ip = header?.split(",")[0]?.trim();
  if (!ip) return null;
  if (ip === "::1" || ip.startsWith("127.") || ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("169.254.")) return null;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return null;
  return ip;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const lat = url.searchParams.get("lat");
  const lon = url.searchParams.get("lon");
  try {
    if (lat && lon) {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`,
        { headers: { "User-Agent": "YoshonTracker/1.0 (educational country lookup)" } },
      );
      if (!response.ok) return NextResponse.json({ country: null, source: "geo", error: "Reverse geocoding failed." });
      const json = (await response.json()) as { address?: { country_code?: string } };
      const code = (json.address?.country_code || "").toUpperCase();
      const country = code === "US" || code === "CA" ? code : null;
      return NextResponse.json({ country, detected: code || null, source: "geo" });
    }
    const forwarded = clientIp(request.headers.get("x-forwarded-for"));
    const ipUrl = forwarded ? `https://ipwho.is/${encodeURIComponent(forwarded)}` : "https://ipwho.is/";
    const response = await fetch(ipUrl, { headers: { "User-Agent": "YoshonTracker/1.0" } });
    if (!response.ok) return NextResponse.json({ country: null, source: "ip", error: "IP lookup failed." });
    const json = (await response.json()) as { success?: boolean; country_code?: string };
    const code = (json.country_code || "").toUpperCase();
    const country = code === "US" || code === "CA" ? code : null;
    return NextResponse.json({ country, detected: code || null, source: "ip" });
  } catch {
    return NextResponse.json({ country: null, source: lat ? "geo" : "ip", error: "Location lookup failed." });
  }
}
