import type { Product } from "./types";

const STOP = new Set(["the", "and", "with", "from", "made", "only", "all", "for", "size", "sizes"]);

const DATE_WORDS = new Set([
  "best", "before", "used", "date", "code", "codes", "packing", "lot", "julian",
  "freshest", "month", "year", "day", "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec",
]);

export function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((word) => word.length > 2 && !STOP.has(word));
}

export function scoreProduct(product: Product, queryTokens: string[]): number {
  if (queryTokens.length === 0) return 0;
  const hay = new Set(tokens(`${product.brand} ${product.name} ${product.category}`));
  let score = 0;
  for (const token of queryTokens) {
    if (hay.has(token)) score += token.length > 5 ? 3 : 2;
    else if ([...hay].some((word) => word.startsWith(token) || token.startsWith(word))) score += 1;
  }
  return score;
}

export function searchProducts(products: Product[], query: string, limit = 8): Product[] {
  const queryTokens = tokens(query).filter((word) => !DATE_WORDS.has(word) && !/^\d+$/.test(word));
  return products
    .map((product) => ({ product, score: scoreProduct(product, queryTokens) }))
    .filter((row) => row.score >= 2)
    .sort((a, b) => b.score - a.score || Number(b.product.current) - Number(a.product.current))
    .slice(0, limit)
    .map((row) => row.product);
}
