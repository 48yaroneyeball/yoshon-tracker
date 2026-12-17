import { NextResponse } from "next/server";
import { judgeCode, parseGs1 } from "@/lib/codes";
import { getProducts } from "@/lib/db";
import { presentedStatus } from "@/lib/labels";
import { searchProducts } from "@/lib/match";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface OffProduct {
  product_name?: string;
  brands?: string;
  code?: string;
  categories?: string;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    barcode?: string;
    codeText?: string;
    query?: string;
  };
  const barcode = (body.barcode || "").trim();
  const codeText = (body.codeText || "").trim();
  const parsed = parseGs1(`${barcode} ${codeText}`);
  const gtin = (parsed.gtin || barcode).replace(/\D/g, "");

  let off: OffProduct | null = null;
  let offError = "";
  if (gtin.length >= 8 && gtin.length <= 14) {
    try {
      const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${gtin}.json`, {
        headers: { "User-Agent": "YoshonTracker/1.0 (educational)" },
      });
      if (response.ok) {
        const json = (await response.json()) as { status?: number; product?: OffProduct };
        if (json.status === 1 && json.product) off = json.product;
        else offError = "Open Food Facts has no product for this barcode.";
      } else offError = `Open Food Facts returned ${response.status}.`;
    } catch {
      offError = "Open Food Facts could not be reached.";
    }
  }

  const products = getProducts();
  const byUpc = gtin.length >= 8 ? products.filter((product) => product.upc === gtin) : [];
  const typedName = /^\d[\d\s-]*$/.test(barcode) ? "" : barcode;
  const query = [body.query, off?.brands, off?.product_name, typedName].filter(Boolean).join(" ");
  const searched = byUpc.length > 0 ? byUpc : searchProducts(products, query);
  const currentFirst = [...searched].sort((a, b) => Number(b.current) - Number(a.current));
  const match = currentFirst[0];
  const verdict = match ? judgeCode(match, codeText || parsed.lot || parsed.expiry || parsed.production || "") : null;

  return NextResponse.json({
    parsed,
    openFoodFacts: off
      ? { name: off.product_name || "", brand: off.brands || "", categories: off.categories || "" }
      : null,
    offError,
    matches: currentFirst.slice(0, 5).map((product) => ({
      slug: product.slug,
      brand: product.brand,
      name: product.name,
      status: presentedStatus(product.status, product.crossChecks),
      current: product.current,
      season: product.season,
      country: product.country,
      category: product.category,
      cutoffLabel: product.cutoffLabel,
      rule: product.rule,
      codeHint: product.codeHint,
      conditions: product.conditions,
      sourceUrl: product.sourceUrl,
      sourceAgency: product.sourceAgency,
      primarySource: product.primarySource,
      lastVerified: product.lastVerified,
    })),
    verdict,
    note: match
      ? "The match is a text overlap with the stored source entry. It is not a certification. If the code is not confirmed yoshon, treat it as chodosh."
      : "No stored source entry matched. Not confirmed yoshon — treat as chodosh / avoid.",
  });
}
