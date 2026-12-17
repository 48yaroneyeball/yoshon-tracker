import { XMLParser } from "fast-xml-parser";
import type { NewsItem } from "./types";

const TTL_MS = 20 * 60 * 1000;
const parser = new XMLParser({ ignoreAttributes: false });

const QUERIES = [
  { q: '"yoshon" OR "chodosh" OR "chadash" grain', gl: "US" },
  { q: '"yoshon" (flour OR beer OR oats OR pasta OR cereal OR cracker OR kashrus)', gl: "US" },
  { q: '"yoshon" OR "chodosh" (Canada OR Canadian OR Montreal OR COR)', gl: "CA" },
  { q: '"Star-K" yoshon OR "barley malt" chodosh', gl: "US" },
];

const HIGH_SIGNAL = [
  "chodosh",
  "yoshon",
  "cutoff",
  "cut-off",
  "best before",
  "pesach",
  "omer",
  "cor",
  "star-k",
  "ou",
  "crc",
  "mk",
  "barley malt",
  "beer",
  "flour",
];

let cache: { at: number; items: NewsItem[]; errors: string[] } | null = null;

function asArray<T>(value: T | T[] | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "#text" in value) return String((value as { "#text": string })["#text"]);
  return "";
}

function countryOf(title: string): "US" | "CA" | "BOTH" {
  const t = title.toLowerCase();
  const ca = /\b(canada|canadian|montreal|toronto|ottawa|quebec)\b/.test(t);
  const us = /\b(u\.s\.|usa|united states|america|star-k|ou kosher)\b/.test(t);
  if (ca && us) return "BOTH";
  if (ca) return "CA";
  if (us) return "US";
  return "BOTH";
}

function topicsOf(title: string): string[] {
  const t = title.toLowerCase();
  const topics: string[] = [];
  if (/cutoff|cut-off|date code|harvest|pesach|omer|chodosh/.test(t)) topics.push("season-cutoffs");
  if (/ou|star-k|crc|cor|kof-k|ok kosher|kashrus|agency|montreal kosher/.test(t)) topics.push("agency-announcements");
  if (/flour|cereal|pasta|beer|cracker|oat|barley|malt|bread/.test(t)) topics.push("products");
  if (/canada|canadian|montreal|toronto/.test(t)) topics.push("canada");
  if (topics.length === 0) topics.push("season-cutoffs");
  return topics;
}

function relevant(title: string): boolean {
  return /\b(yoshon|chodosh|chadash)\b/i.test(title);
}

function signalsOf(title: string): string[] {
  const t = title.toLowerCase();
  return HIGH_SIGNAL.filter((word) => t.includes(word));
}

async function fetchQuery(q: string, gl: string): Promise<NewsItem[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-US&gl=${gl}&ceid=${gl}:en`;
  const response = await fetch(url, {
    headers: { "User-Agent": "YoshonTracker/1.0 (educational news monitor)" },
    next: { revalidate: 1200 },
  });
  if (!response.ok) throw new Error(`Google News ${response.status}`);
  const xml = await response.text();
  const doc = parser.parse(xml) as { rss?: { channel?: { item?: unknown } } };
  return asArray(doc.rss?.channel?.item).map((item) => {
    const row = item as { title?: unknown; link?: unknown; pubDate?: unknown; source?: unknown };
    const title = textOf(row.title).replace(/\s+-\s+[^-]+$/, "").trim();
    const link = textOf(row.link);
    const source = textOf(row.source) || "Google News";
    const publishedAt = row.pubDate ? new Date(textOf(row.pubDate)).toISOString() : new Date(0).toISOString();
    return {
      id: Buffer.from(link || title).toString("base64url").slice(0, 24),
      title,
      url: link,
      source,
      publishedAt,
      country: countryOf(`${title} ${source}`),
      topics: topicsOf(`${title} ${source}`),
      highSignal: signalsOf(`${title} ${source}`),
    };
  });
}

export async function getNews(force = false): Promise<{ items: NewsItem[]; checkedAt: string; errors: string[] }> {
  if (!force && cache && Date.now() - cache.at < TTL_MS) {
    return { items: cache.items, checkedAt: new Date(cache.at).toISOString(), errors: cache.errors };
  }
  const errors: string[] = [];
  const collected: NewsItem[] = [];
  await Promise.all(
    QUERIES.map(async (query) => {
      try {
        collected.push(...(await fetchQuery(query.q, query.gl)));
      } catch (error) {
        errors.push(error instanceof Error ? error.message : "A news query failed");
      }
    }),
  );
  const seen = new Set<string>();
  const items = collected
    .filter((item) => item.title && item.url && relevant(item.title))
    .filter((item) => {
      const key = item.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));
  const at = Date.now();
  cache = { at, items, errors };
  return { items, checkedAt: new Date(at).toISOString(), errors };
}
