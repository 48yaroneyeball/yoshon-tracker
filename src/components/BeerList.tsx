"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { More } from "@/components/More";
import { countryLabel, oneSentence, productTitle, statusClass, statusLabel } from "@/lib/labels";

export interface BeerCard {
  slug: string;
  brand: string;
  name: string;
  country: string;
  status: string;
  cutoffLabel: string;
  rule: string;
  codeHint: string;
  conditions: string;
  sourceUrl: string;
  primarySource: string;
}

export function BeerList({ beers }: { beers: BeerCard[] }) {
  const [q, setQ] = useState("");
  const [country, setCountry] = useState("");
  const shown = useMemo(() => {
    return beers.filter((beer) => {
      if (country && beer.country !== country && beer.country !== "BOTH") return false;
      if (!q.trim()) return true;
      const hay = `${beer.brand} ${beer.name}`.toLowerCase();
      return hay.includes(q.trim().toLowerCase());
    });
  }, [beers, q, country]);

  return (
    <div className="space-y-4">
      <h1 className="serif text-4xl">Beer</h1>
      <p>Yoshon only if the date on the can is early enough.</p>
      <input className="field w-full" placeholder="Search a beer" value={q} onChange={(event) => setQ(event.target.value)} />
      <div className="chip-row">
        {[
          ["", "All"],
          ["US", "United States"],
          ["CA", "Canada"],
        ].map(([value, label]) => (
          <button key={label} className={`btn ${country === value ? "primary" : ""}`} type="button" onClick={() => setCountry(value)}>
            {label}
          </button>
        ))}
      </div>
      {shown.length === 0 && <p>No beer on this list matches. Treat an unlisted beer as chodosh.</p>}
      <div className="space-y-3">
        {shown.map((beer) => (
          <article key={beer.slug} className={`verdict ${statusClass(beer.status)}`}>
            <strong>{statusLabel(beer.status)}</strong>
            <p>{productTitle(beer.brand, beer.name)}</p>
            <p>{oneSentence(beer.status, beer.cutoffLabel, beer.conditions)}</p>
            <p className="text-sm">{countryLabel(beer.country)}</p>
            <More label="Sources">
              <p>{beer.rule}</p>
              {beer.codeHint && <p>{beer.codeHint}</p>}
              {beer.conditions && <p>{beer.conditions}</p>}
              <p><a className="underline" href={beer.sourceUrl}>{beer.primarySource}</a></p>
              <p><Link className="underline" href={`/products/${beer.slug}`}>Full entry</Link></p>
            </More>
          </article>
        ))}
      </div>
    </div>
  );
}
