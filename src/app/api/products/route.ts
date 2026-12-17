import { NextResponse } from "next/server";
import { getProducts } from "@/lib/db";
import { presentedStatus } from "@/lib/labels";
import type { CountryCode, YoshonStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const country = url.searchParams.get("country") || "";
  const category = url.searchParams.get("category") || "";
  const status = url.searchParams.get("status") || "";
  const season = url.searchParams.get("season") || "current";
  const grain = url.searchParams.get("grain") || "";
  const includeUnspecified = url.searchParams.get("unspecified") !== "0";
  const page = Math.max(1, Number(url.searchParams.get("page") || "1"));
  const pageSize = Math.min(60, Math.max(1, Number(url.searchParams.get("pageSize") || "24")));

  let rows = getProducts();
  if (season === "current") rows = rows.filter((row) => row.current);
  else if (season === "archived") rows = rows.filter((row) => !row.current);
  if (category) rows = rows.filter((row) => row.category === category);
  if (status) rows = rows.filter((row) => presentedStatus(row.status, row.crossChecks) === (status as YoshonStatus));
  if (grain) rows = rows.filter((row) => row.grain.includes(grain));
  if (country === "US" || country === "CA") {
    rows = rows.filter((row) => {
      if (row.country === country || row.country === "BOTH") return true;
      return includeUnspecified && row.country === "UNSPECIFIED";
    });
  } else if (country === "OTHER") {
    rows = rows.filter((row) => row.country === "OTHER");
  }
  if (q) {
    rows = rows.filter((row) => `${row.brand} ${row.name} ${row.rule} ${row.category}`.toLowerCase().includes(q));
  }
  rows = [...rows].sort((a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name));
  const start = (page - 1) * pageSize;
  const slice = rows.slice(start, start + pageSize).map((row) => ({
    id: row.id,
    slug: row.slug,
    brand: row.brand,
    name: row.name,
    category: row.category,
    grain: row.grain,
    country: row.country as CountryCode,
    status: presentedStatus(row.status, row.crossChecks) as YoshonStatus,
    season: row.season,
    current: row.current,
    cutoffLabel: row.cutoffLabel,
    conditions: row.conditions,
    sourceAgency: row.sourceAgency,
    lastVerified: row.lastVerified,
    primarySource: row.primarySource,
  }));
  return NextResponse.json({
    total: rows.length,
    page,
    pageSize,
    products: slice,
  });
}
