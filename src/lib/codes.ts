import type { Decoder, Product } from "./types";

export interface ParsedCode {
  gtin?: string;
  lot?: string;
  expiry?: string;
  production?: string;
  raw: string;
}

export interface Verdict {
  result: "yoshon" | "chodosh" | "unknown" | "conditional";
  detail: string;
}

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9,
  september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};

export function parseGs1(raw: string): ParsedCode {
  const parsed: ParsedCode = { raw };
  const paren = /\((\d{2,4})\)\s*([^\s()]+)/g;
  let match: RegExpExecArray | null;
  const source = raw.trim();
  while ((match = paren.exec(source))) {
    const ai = match[1];
    const value = match[2];
    if (ai === "01") parsed.gtin = value;
    else if (ai === "10") parsed.lot = value;
    else if (ai === "17") parsed.expiry = yyMmDd(value);
    else if (ai === "11") parsed.production = yyMmDd(value);
  }
  if (!parsed.gtin) {
    const digits = source.replace(/\D/g, "");
    if (digits.length === 12 || digits.length === 13 || digits.length === 14) parsed.gtin = digits;
  }
  return parsed;
}

function yyMmDd(value: string): string | undefined {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 6) return undefined;
  const yy = Number(digits.slice(0, 2));
  const mm = Number(digits.slice(2, 4));
  const dd = Number(digits.slice(4, 6));
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return undefined;
  return `${2000 + yy}-${pad(mm)}-${pad(dd)}`;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function findIsoDate(text: string): string | null {
  const compact = text.trim();
  const iso = compact.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  const glued = compact.toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s*(\d{1,2})\s*(\d{2,4})\b/);
  if (glued) {
    const month = MONTHS[glued[1]];
    const day = Number(glued[2]);
    const year = normalizeYear(glued[3]);
    if (month && day >= 1 && day <= 31 && year) return `${year}-${pad(month)}-${pad(day)}`;
  }

  const numeric = compact.match(/\b(\d{1,2})[\/\-\s](\d{1,2})[\/\-\s](\d{2,4})\b/);
  if (numeric) {
    const month = Number(numeric[1]);
    const day = Number(numeric[2]);
    const year = normalizeYear(numeric[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year) {
      return `${year}-${pad(month)}-${pad(day)}`;
    }
  }

  const monthOnly = compact.toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s*(20\d{2})\b/);
  if (monthOnly) {
    const month = MONTHS[monthOnly[1]];
    const year = Number(monthOnly[2]);
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return `${year}-${pad(month)}-${pad(last)}`;
  }
  return null;
}

function normalizeYear(raw: string): number | null {
  const n = Number(raw);
  if (raw.length === 4 && n > 2020 && n < 2040) return n;
  if (raw.length === 2) return 2000 + n;
  if (raw.length === 1) return 2020 + n;
  return null;
}

export function findJulian(text: string): { yearDigit: number; julian: number } | null {
  const matches = [...text.matchAll(/(?:^|[^\d])(\d)(\d{3})(?!\d)/g)]
    .map((m) => ({ yearDigit: Number(m[1]), julian: Number(m[2]) }))
    .filter((m) => m.julian >= 1 && m.julian <= 366);
  if (matches.length !== 1) return null;
  return matches[0];
}

export function judgeCode(product: Product, codeText: string): Verdict {
  const text = codeText.trim();
  if (!text) {
    return {
      result: "unknown",
      detail: product.cutoffLabel
        ? `No code was entered. The published cutoff is: ${product.cutoffLabel}. Not confirmed yoshon — treat as chodosh / avoid.`
        : "No code was entered, and this entry does not publish a single date the app can compare. Not confirmed yoshon — treat as chodosh / avoid.",
    };
  }
  if (!product.decoder) {
    return {
      result: "unknown",
      detail: product.codeHint
        ? `This code is not compared automatically. The source says: ${product.codeHint} Not confirmed yoshon — treat as chodosh / avoid.`
        : "The source does not publish a code format the app can compare. Not confirmed yoshon — treat as chodosh / avoid.",
    };
  }
  const compared = compareDecoder(product.decoder, text);
  if (!compared) {
    return {
      result: "unknown",
      detail: `Could not read a ${product.decoder.type.replaceAll("_", " ")} from “${text}”. ${product.codeHint} Not confirmed yoshon — treat as chodosh / avoid.`.trim(),
    };
  }
  if (product.conditions && compared.result === "yoshon") {
    return {
      result: "unknown",
      detail: `${compared.detail} The source also requires: ${product.conditions} Those conditions are not confirmed from the code alone. Not confirmed yoshon — treat as chodosh / avoid.`,
    };
  }
  return compared;
}

function compareDecoder(decoder: Decoder, text: string): Verdict | null {
  if (decoder.type === "julian" && decoder.yearDigit != null && decoder.julian != null) {
    const found = findJulian(text);
    if (!found) return null;
    const limit = decoder.yearDigit * 1000 + decoder.julian;
    const scannedValue = found.yearDigit * 1000 + found.julian;
    if (scannedValue <= limit) {
      return {
        result: "yoshon",
        detail: `Code ${found.yearDigit}${String(found.julian).padStart(3, "0")} is on or before ${decoder.yearDigit}${String(decoder.julian).padStart(3, "0")}.`,
      };
    }
    return {
      result: "chodosh",
      detail: `Code ${found.yearDigit}${String(found.julian).padStart(3, "0")} is after ${decoder.yearDigit}${String(decoder.julian).padStart(3, "0")}.`,
    };
  }
  const iso = findIsoDate(text);
  if (!iso || !decoder.iso) return null;
  if (decoder.type === "on_or_before_month") {
    const scanned = iso.slice(0, 7);
    const limit = decoder.iso.slice(0, 7);
    if (scanned <= limit) {
      return { result: "yoshon", detail: `${iso} falls in or before ${limit}, the month named by the list.` };
    }
    return { result: "chodosh", detail: `${iso} is after ${limit}, the month named by the list.` };
  }
  if (iso <= decoder.iso) {
    return { result: "yoshon", detail: `${iso} is on or before the published cutoff ${decoder.iso}.` };
  }
  return { result: "chodosh", detail: `${iso} is after the published cutoff ${decoder.iso}.` };
}
