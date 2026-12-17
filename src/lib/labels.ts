import type { CountryCode, YoshonStatus } from "./types";

export const NOT_CONFIRMED = "Not confirmed yoshon — treat as chodosh / avoid";

/** When sources disagree, the status shown is the stricter one. Source quotations are unchanged. */
export function presentedStatus(status: string, crossChecks?: { result: string }[]): string {
  if (!crossChecks?.some((check) => check.result === "conflict")) return status;
  if (status === "chodosh" || status === "not_kosher") return status;
  return "unknown";
}

export function statusLabel(status: YoshonStatus | string): string {
  if (status === "always_yoshon" || status === "yoshon") return "Yoshon";
  if (status === "yoshon_before_code") return "Check the date";
  if (status === "chodosh") return "Chodosh — avoid";
  if (status === "not_kosher") return "Not kosher";
  return "Not confirmed";
}

export function oneSentence(status: string, cutoff?: string, note?: string): string {
  if ((status === "always_yoshon" || status === "yoshon") && note) return note;
  if (status === "always_yoshon" || status === "yoshon") return "This is yoshon. You can use it.";
  if (status === "chodosh") return "This is chodosh. Do not use it.";
  if (status === "not_kosher") return "This is not kosher. Do not use it.";
  if (status === "yoshon_before_code") {
    return cutoff
      ? `Yoshon only if the package date is ${cutoff.replace(/^on or before /i, "on or before ")}.`
      : "Yoshon only if the date on the package is early enough.";
  }
  return "This is not confirmed yoshon. Treat it as chodosh and do not use it.";
}

export function codeSentence(result?: string): string {
  if (result === "yoshon") return "This date is early enough. It is yoshon.";
  if (result === "chodosh") return "This date is too late. Do not use it.";
  return "This is not confirmed yoshon. Treat it as chodosh and do not use it.";
}

export function verdictLabel(result: string | undefined): string {
  if (result === "yoshon") return "Yoshon";
  if (result === "chodosh") return "Chodosh";
  return NOT_CONFIRMED;
}

export function statusClass(status: string): string {
  if (status === "always_yoshon" || status === "yoshon") return "yoshon";
  if (status === "yoshon_before_code") return "check";
  return "chodosh";
}

export function productTitle(brand: string, name: string): string {
  const brandName = brand.toLowerCase();
  const productName = name.toLowerCase();
  if (productName.startsWith(brandName) || productName.includes(brandName)) return name;
  return `${brand} ${name}`.trim();
}

export function countryLabel(country: CountryCode | string): string {
  if (country === "US") return "United States";
  if (country === "CA") return "Canada";
  if (country === "BOTH") return "US and Canada";
  if (country === "OTHER") return "Other country";
  return "Country not stated";
}

export function cutoffDate(label?: string): string | null {
  if (!label) return null;
  const months: Record<string, string> = {
    jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
    jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
  };
  const monthFirst = label.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})/i);
  if (monthFirst) {
    const month = months[monthFirst[1].slice(0, 3).toLowerCase()];
    return `${monthFirst[3]}-${month}-${monthFirst[2].padStart(2, "0")}`;
  }
  const dayFirst = label.match(/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{4})/i);
  if (dayFirst) {
    const month = months[dayFirst[2].slice(0, 3).toLowerCase()];
    return `${dayFirst[3]}-${month}-${dayFirst[1].padStart(2, "0")}`;
  }
  return null;
}
