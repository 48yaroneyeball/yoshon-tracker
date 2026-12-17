"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icons";
import { LargeTitle } from "@/components/LargeTitle";
import { More } from "@/components/More";
import { SearchField } from "@/components/SearchField";
import { Segmented } from "@/components/Segmented";
import { StatusBadge, toneOf } from "@/components/status";
import { countryLabel, oneSentence, productTitle, statusLabel } from "@/lib/labels";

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
    <LargeTitle title="Beer" subtitle="Yoshon only if the date on the can is early enough.">
      <SearchField value={q} onChange={setQ} placeholder="Search a beer" />
      <Segmented
        label="Country"
        value={country}
        onChange={setCountry}
        options={[
          { value: "", label: "All" },
          { value: "US", label: "United States" },
          { value: "CA", label: "Canada" },
        ]}
      />
      {shown.length === 0 ? <p className="note plain">No beer on this list matches. Treat an unlisted beer as chodosh.</p> : null}
      <div className="stack" style={{ marginTop: 16 }}>
        {shown.map((beer) => (
          <article key={beer.slug} className="group">
            <Link href={`/products/${beer.slug}`} className="row align-top">
              <StatusBadge status={beer.status} />
              <span className="row-copy">
                <span className="row-title">{productTitle(beer.brand, beer.name)}</span>
                <span className="row-note">
                  <span className={`row-status tone-${toneOf(beer.status)}`}>{statusLabel(beer.status)}</span>
                  {" · "}
                  {countryLabel(beer.country)}
                </span>
                <span className="row-note">{oneSentence(beer.status, beer.cutoffLabel, beer.conditions)}</span>
              </span>
              <Icon name="chevron" size={14} />
            </Link>
            <More label="Sources">
              <p>{beer.rule}</p>
              {beer.codeHint ? <p>{beer.codeHint}</p> : null}
              {beer.conditions ? <p>{beer.conditions}</p> : null}
              <p><a href={beer.sourceUrl}>{beer.primarySource}</a></p>
              <p><Link href={`/products/${beer.slug}`}>Full entry</Link></p>
            </More>
          </article>
        ))}
      </div>
    </LargeTitle>
  );
}
