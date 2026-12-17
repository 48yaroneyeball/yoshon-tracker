"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/Icons";
import { LargeTitle } from "@/components/LargeTitle";
import { LocationBar } from "@/components/LocationBar";
import { SearchField } from "@/components/SearchField";
import { Sheet } from "@/components/Sheet";
import { SkeletonRows } from "@/components/SkeletonRows";
import { oneSentence, productTitle, statusLabel } from "@/lib/labels";
import { readRecent, type RecentCheck } from "@/components/RememberCheck";
import { StatusDot, toneOf } from "@/components/status";

const Scanner = dynamic(() => import("@/components/Scanner").then((mod) => mod.Scanner), {
  ssr: false,
  loading: () => <p className="note">Opening the checker.</p>,
});

interface Row {
  slug: string;
  brand: string;
  name: string;
  status: string;
  cutoffLabel: string;
  conditions?: string;
}

export function CheckHome({ seasonYear, seasonDetail }: { seasonYear: string; seasonDetail: string }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recent, setRecent] = useState<RecentCheck[]>([]);
  const [sheet, setSheet] = useState<null | "barcode" | "photo">(null);
  const closeSheet = useCallback(() => setSheet(null), []);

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

  const searching = q.trim().length >= 2;

  return (
    <LargeTitle title="Yoshon" subtitle="Scan it, photograph the date, or search the name.">
      <SearchField value={q} onChange={setQ} placeholder="Search by name" label="Search by name" />
      {searching ? (
        <div className="block">
          {loading ? <SkeletonRows label="Searching" /> : null}
          {error ? <p className="note plain">{error}</p> : null}
          {!loading && rows.length === 0 && !error ? <p className="note plain">No matching product. Treat it as chodosh.</p> : null}
          {rows.length > 0 ? (
            <div className="group">
              {rows.map((row) => (
                <Link key={row.slug} href={`/products/${row.slug}`} className="row align-top">
                  <StatusDot status={row.status} />
                  <span className="row-copy">
                    <span className="row-title">{productTitle(row.brand, row.name)}</span>
                    <span className={`row-status tone-${toneOf(row.status)}`}>
                      {statusLabel(row.status)}
                    </span>
                    <span className="row-note">{oneSentence(row.status, row.cutoffLabel, row.conditions)}</span>
                  </span>
                  <Icon name="chevron" size={14} />
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      ) : (
        <>
          <div className="tiles">
            <button type="button" className="tile" onClick={() => setSheet("barcode")}>
              <span className="badge blue lg"><Icon name="scan" size={26} /></span>
              <span className="tile-label">Scan barcode</span>
            </button>
            <button type="button" className="tile" onClick={() => setSheet("photo")}>
              <span className="badge orange lg"><Icon name="camera" size={26} filled /></span>
              <span className="tile-label">Photo of the date</span>
            </button>
          </div>
          <LocationBar />
          {recent.length > 0 ? (
            <section>
              <h2 className="section-label">Recent checks</h2>
              <div className="group">
                {recent.map((item) => (
                  <Link key={item.slug} href={`/products/${item.slug}`} className="row align-top">
                    <StatusDot status={item.status} />
                    <span className="row-copy">
                      <span className="row-title">{item.title}</span>
                      <span className={`row-status tone-${toneOf(item.status)}`}>
                        {statusLabel(item.status)}
                      </span>
                      <span className="row-note">{item.sentence}</span>
                    </span>
                    <Icon name="chevron" size={14} />
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
          <section>
            <h2 className="section-label">This Season</h2>
            <Link href="/overview" className="season-card">
              <span className="badge green lg"><Icon name="wheat" size={24} /></span>
              <span className="season-copy">
                <span className="season-year">{seasonYear}</span>
                <span className="row-note">{seasonDetail}</span>
              </span>
              <Icon name="chevron" size={14} />
            </Link>
          </section>
        </>
      )}
      <Sheet
        open={sheet !== null}
        title={sheet === "photo" ? "Photo of the date" : "Scan barcode"}
        onClose={closeSheet}
      >
        {sheet ? <Scanner mode={sheet} embedded /> : null}
      </Sheet>
    </LargeTitle>
  );
}
