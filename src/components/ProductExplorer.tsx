"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { oneSentence, productTitle, statusClass, statusLabel } from "@/lib/labels";
import type { CountryCode, YoshonStatus } from "@/lib/types";
import { readWatchCountry } from "./LocationBar";

interface Row {
  slug: string;
  brand: string;
  name: string;
  category: string;
  country: CountryCode;
  status: YoshonStatus;
  season: string;
  current: boolean;
  cutoffLabel: string;
  conditions?: string;
  sourceAgency: string;
  lastVerified: string;
}

export function ProductExplorer({ initialCategory = "", title = "Products", intro = "" }: { initialCategory?: string; title?: string; intro?: string }) {
  const [q, setQ] = useState("");
  const [country, setCountry] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [status, setStatus] = useState("");
  const [season, setSeason] = useState(initialCategory === "beer" ? "current" : "current");
  const [unspecified, setUnspecified] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!initialCategory) {
      const watched = readWatchCountry();
      if (watched !== "BOTH") setCountry(watched);
    }
    const onLocation = () => {
      if (initialCategory) return;
      const watched = readWatchCountry();
      setCountry(watched === "BOTH" ? "" : watched);
    };
    window.addEventListener("yoshon-location", onLocation);
    return () => window.removeEventListener("yoshon-location", onLocation);
  }, [initialCategory]);

  useEffect(() => {
    const params = new URLSearchParams({ season, page: String(page), unspecified: unspecified ? "1" : "0" });
    if (q) params.set("q", q);
    if (country) params.set("country", country);
    if (category) params.set("category", category);
    if (status) params.set("status", status);
    const handle = window.setTimeout(() => {
      setLoading(true);
      fetch(`/api/products?${params}`)
        .then((response) => response.json())
        .then((json: { total: number; products: Row[] }) => {
          setTotal(json.total);
          setRows(json.products);
          setError("");
        })
        .catch(() => setError("The product list could not be loaded."))
        .finally(() => setLoading(false));
    }, 200);
    return () => window.clearTimeout(handle);
  }, [q, country, category, status, season, unspecified, page]);

  return (
    <section className="space-y-4">
      <div>
        <h1 className="serif text-4xl">{title}</h1>
        <p>{intro || (loading ? "Loading." : `${total} products.`)}</p>
      </div>
      <div className="grid gap-2 md:grid-cols-4">
        <input className="field md:col-span-2" placeholder="Search by name" value={q} onChange={(event) => { setPage(1); setQ(event.target.value); }} />
        <select className="field" value={country} onChange={(event) => { setPage(1); setCountry(event.target.value); }}>
          <option value="">All countries</option>
          <option value="US">United States</option>
          <option value="CA">Canada</option>
          <option value="OTHER">Other countries</option>
        </select>
        <select className="field" value={category} onChange={(event) => { setPage(1); setCategory(event.target.value); }}>
          {["", "beer", "flour", "pasta", "cereal", "oats", "crackers", "bread", "cookies", "barley", "establishment"].map((value) => (
            <option key={value} value={value}>{value || "All categories"}</option>
          ))}
        </select>
        <select className="field" value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }}>
          <option value="">Any answer</option>
          <option value="always_yoshon">Yoshon</option>
          <option value="yoshon_before_code">Check the date</option>
          <option value="chodosh">Chodosh — avoid</option>
          <option value="not_kosher">Not kosher</option>
          <option value="unknown">Not confirmed</option>
        </select>
        <select className="field" value={season} onChange={(event) => { setPage(1); setSeason(event.target.value); }}>
          <option value="current">Current 5787 season</option>
          <option value="archived">Archived, not current</option>
          <option value="all">Current and archived</option>
        </select>
        <label className="flex items-center gap-2 text-sm md:col-span-2">
          <input type="checkbox" checked={unspecified} onChange={(event) => { setPage(1); setUnspecified(event.target.checked); }} />
          Include products with no country listed
        </label>
      </div>
      {error && <p>{error}</p>}
      {!loading && rows.length === 0 && <p>Nothing matched. Treat an unlisted product as chodosh.</p>}
      <div className="space-y-3">
        {rows.map((row) => (
          <Link key={row.slug} href={`/products/${row.slug}`} className={`verdict block ${statusClass(row.status)}`}>
            <strong>{statusLabel(row.status)}</strong>
            <p>{productTitle(row.brand, row.name)}</p>
            <p>{oneSentence(row.status, row.cutoffLabel, row.conditions)}</p>
          </Link>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <button className="btn" type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
        <span className="text-sm text-[var(--muted)]">Page {page}</span>
        <button className="btn" type="button" disabled={page * 24 >= total} onClick={() => setPage((value) => value + 1)}>Next</button>
      </div>
    </section>
  );
}
