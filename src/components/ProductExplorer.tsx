"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icons";
import { LargeTitle } from "@/components/LargeTitle";
import { SearchField } from "@/components/SearchField";
import { SkeletonRows } from "@/components/SkeletonRows";
import { StatusBadge, toneOf } from "@/components/status";
import { oneSentence, productTitle, statusLabel } from "@/lib/labels";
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

  const subtitle = intro || (loading ? "Loading." : `${total} products.`);

  return (
    <LargeTitle title={title} subtitle={subtitle} back>
      <SearchField
        value={q}
        onChange={(value) => {
          setPage(1);
          setQ(value);
        }}
        placeholder="Search by name"
      />
      <div className="group" style={{ marginTop: 16 }}>
        <label className="select-row">
          <span className="sr-only">All countries</span>
          <select value={country} onChange={(event) => { setPage(1); setCountry(event.target.value); }}>
            <option value="">All countries</option>
            <option value="US">United States</option>
            <option value="CA">Canada</option>
            <option value="OTHER">Other countries</option>
          </select>
          <Icon name="chevron" size={14} />
        </label>
        <label className="select-row">
          <span className="sr-only">All categories</span>
          <select value={category} onChange={(event) => { setPage(1); setCategory(event.target.value); }}>
            {["", "beer", "flour", "pasta", "cereal", "oats", "crackers", "bread", "cookies", "barley", "establishment"].map((value) => (
              <option key={value} value={value}>{value || "All categories"}</option>
            ))}
          </select>
          <Icon name="chevron" size={14} />
        </label>
        <label className="select-row">
          <span className="sr-only">Any answer</span>
          <select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }}>
            <option value="">Any answer</option>
            <option value="always_yoshon">Yoshon</option>
            <option value="yoshon_before_code">Check the date</option>
            <option value="chodosh">Chodosh — avoid</option>
            <option value="not_kosher">Not kosher</option>
            <option value="unknown">Not confirmed</option>
          </select>
          <Icon name="chevron" size={14} />
        </label>
        <label className="select-row">
          <span className="sr-only">Current 5787 season</span>
          <select value={season} onChange={(event) => { setPage(1); setSeason(event.target.value); }}>
            <option value="current">Current 5787 season</option>
            <option value="archived">Archived, not current</option>
            <option value="all">Current and archived</option>
          </select>
          <Icon name="chevron" size={14} />
        </label>
        <label className="row switch-row">
          <span>Include products with no country listed</span>
          <input className="switch" type="checkbox" checked={unspecified} onChange={(event) => { setPage(1); setUnspecified(event.target.checked); }} />
        </label>
      </div>
      {error ? <p className="note warn">{error}</p> : null}
      {!loading && rows.length === 0 ? <p className="note plain">Nothing matched. Treat an unlisted product as chodosh.</p> : null}
      {loading && rows.length === 0 ? <div style={{ marginTop: 16 }}><SkeletonRows label="Loading." /></div> : null}
      <div className="group" style={{ marginTop: 16 }}>
        {rows.map((row) => (
          <Link key={row.slug} href={`/products/${row.slug}`} className="row align-top">
            <StatusBadge status={row.status} />
            <span className="row-copy">
              <span className="row-title">{productTitle(row.brand, row.name)}</span>
              <span className={`row-status tone-${toneOf(row.status)}`}>{statusLabel(row.status)}</span>
              <span className="row-note">{oneSentence(row.status, row.cutoffLabel, row.conditions)}</span>
            </span>
            <Icon name="chevron" size={14} />
          </Link>
        ))}
      </div>
      <div className="pager">
        <button type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
        <span>Page {page}</span>
        <button type="button" disabled={page * 24 >= total} onClick={() => setPage((value) => value + 1)}>Next</button>
      </div>
    </LargeTitle>
  );
}
