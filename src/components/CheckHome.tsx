"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icons";
import { LocationBar } from "@/components/LocationBar";
import { oneSentence, productTitle, statusClass, statusLabel } from "@/lib/labels";
import { readRecent, type RecentCheck } from "@/components/RememberCheck";

interface Row {
  slug: string;
  brand: string;
  name: string;
  status: string;
  cutoffLabel: string;
  conditions?: string;
}

export function CheckHome() {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recent, setRecent] = useState<RecentCheck[]>([]);

  useEffect(() => {
    setRecent(readRecent());
  }, []);

  useEffect(() => {
    if (q.trim().length < 2) {
      setRows([]);
      setError("");
      return;
    }
    const handle = window.setTimeout(() => {
      setLoading(true);
      fetch(`/api/products?q=${encodeURIComponent(q)}&season=current&pageSize=8`)
        .then((response) => response.json())
        .then((json: { products: Row[] }) => {
          setRows(json.products || []);
          setError("");
        })
        .catch(() => setError("Search did not load. Try again."))
        .finally(() => setLoading(false));
    }, 250);
    return () => window.clearTimeout(handle);
  }, [q]);

  return (
    <div className="space-y-4">
      <h1 className="serif text-4xl leading-tight">Is this yoshon?</h1>
      <p>Scan it, photograph the date, or search the name.</p>
      <Link className="action" href="/scan?mode=barcode"><Icon name="scan" /> Scan barcode</Link>
      <Link className="action secondary" href="/scan?mode=photo"><Icon name="camera" /> Photo of the date</Link>
      <label className="block">
        <span className="sr-only">Search by name</span>
        <input className="field w-full" value={q} placeholder="Search by name" onChange={(event) => setQ(event.target.value)} />
      </label>
      <LocationBar />
      {loading && <div className="skeleton" aria-label="Searching" />}
      {error && <p className="card p-4">{error}</p>}
      {!loading && q.trim().length >= 2 && rows.length === 0 && !error && <p className="card p-4">No matching product. Treat it as chodosh.</p>}
      <div className="space-y-3">
        {rows.map((row) => (
          <Link key={row.slug} href={`/products/${row.slug}`} className={`verdict block ${statusClass(row.status)}`}>
            <strong>{statusLabel(row.status)}</strong>
            <p>{productTitle(row.brand, row.name)}</p>
            <p>{oneSentence(row.status, row.cutoffLabel, row.conditions)}</p>
          </Link>
        ))}
      </div>
      {recent.length > 0 && q.trim().length < 2 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">Recent checks</h2>
          {recent.map((item) => (
            <Link key={item.slug} href={`/products/${item.slug}`} className={`verdict block ${statusClass(item.status)}`}>
              <strong>{statusLabel(item.status)}</strong>
              <p>{item.title}</p>
              <p>{item.sentence}</p>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
