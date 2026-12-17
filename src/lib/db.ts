import fs from "fs";
import path from "path";
import type { Cutoff, Product, ProductDatabase, TimelineEvent } from "./types";

const dataDir = path.join(process.cwd(), "data");

let productsCache: ProductDatabase | null = null;

export function getDatabase(): ProductDatabase {
  if (!productsCache) {
    const raw = fs.readFileSync(path.join(dataDir, "products.json"), "utf8");
    productsCache = JSON.parse(raw) as ProductDatabase;
  }
  return productsCache;
}

export function getProducts(): Product[] {
  return getDatabase().products;
}

export function getProduct(slug: string): Product | undefined {
  return getProducts().find((product) => product.slug === slug);
}

export function getCutoffs(): { generatedAt: string; sourceUrl: string; cutoffs: Cutoff[] } {
  return JSON.parse(fs.readFileSync(path.join(dataDir, "cutoffs.json"), "utf8"));
}

export function getTimeline(): { generatedAt: string; events: TimelineEvent[] } {
  return JSON.parse(fs.readFileSync(path.join(dataDir, "timeline.json"), "utf8"));
}

export function getChanges(): {
  generatedAt: string;
  comparedToPrevious: boolean;
  changeCount: number;
  changes: {
    id: string;
    name: string;
    fromStatus: string;
    toStatus: string;
    sourceUrl: string;
  }[];
} {
  return JSON.parse(fs.readFileSync(path.join(dataDir, "changes.json"), "utf8"));
}

export function getScrapeLog(): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(dataDir, "scrape-log.json"), "utf8"));
}
