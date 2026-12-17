import { BeerList } from "@/components/BeerList";
import { getProducts } from "@/lib/db";
import { presentedStatus } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default function BeersPage() {
  const beers = getProducts()
    .filter((product) => product.current && product.category === "beer")
    .sort((a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name))
    .map((product) => ({
      slug: product.slug,
      brand: product.brand,
      name: product.name,
      country: product.country,
      status: presentedStatus(product.status, product.crossChecks),
      cutoffLabel: product.cutoffLabel,
      rule: product.rule,
      codeHint: product.codeHint,
      conditions: product.conditions,
      sourceUrl: product.sourceUrl,
      primarySource: product.primarySource,
    }));
  return <BeerList beers={beers} />;
}
