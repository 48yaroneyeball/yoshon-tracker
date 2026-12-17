export type YoshonStatus = "always_yoshon" | "yoshon_before_code" | "chodosh" | "not_kosher" | "unknown";

export type CountryCode = "US" | "CA" | "BOTH" | "OTHER" | "UNSPECIFIED";

export interface CrossCheck {
  source: string;
  result: "primary" | "confirmed" | "partial" | "conflict" | "not_found" | "unavailable";
  url: string;
  note: string;
}

export interface Decoder {
  type: "on_or_before_date" | "on_or_before_month" | "julian";
  iso?: string;
  yearDigit?: number;
  julian?: number;
}

export interface Product {
  id: string;
  slug: string;
  brand: string;
  name: string;
  upc: string | null;
  category: string;
  grain: string[];
  country: CountryCode;
  status: YoshonStatus;
  rule: string;
  codeHint: string;
  cutoffLabel: string;
  decoder: Decoder | null;
  conditions: string;
  season: string;
  current: boolean;
  primarySource: string;
  sourceUrl: string;
  sourceSnippet: string;
  sourceAgency: string;
  lastVerified: string;
  crossChecks: CrossCheck[];
  archivedReason: string;
}

export interface ProductDatabase {
  generatedAt: string;
  season: string;
  currentRule: string;
  primarySourceAttempt: {
    url: string;
    ok: boolean;
    note: string;
    dns?: string[];
  };
  products: Product[];
}

export interface Cutoff {
  id: string;
  name: string;
  country: string;
  grain: string[];
  status: YoshonStatus;
  rule: string;
  season: string;
  sourceUrl: string;
  source: string;
  tentative: boolean;
}

export interface TimelineEvent {
  date: string;
  title: string;
  summary: string;
  country: "US" | "CA" | "BOTH";
  topic: string;
  source: string;
  url: string;
}

export interface NewsItem {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  country: "US" | "CA" | "BOTH";
  topics: string[];
  highSignal: string[];
}
