"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icons";
import { More } from "@/components/More";
import { SearchField } from "@/components/SearchField";
import { Segmented } from "@/components/Segmented";
import { SkeletonRows } from "@/components/SkeletonRows";
import type { NewsItem } from "@/lib/types";
import { readWatchCountry, type WatchCountry } from "./LocationBar";

const TOPICS = [
  ["", "All topics"],
  ["season-cutoffs", "Season cutoffs"],
  ["agency-announcements", "Agencies"],
  ["products", "Products"],
  ["canada", "Canada"],
];

const SEEN = "yoshon-last-seen";

export function NewsFeed() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [checkedAt, setCheckedAt] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [country, setCountry] = useState<WatchCountry | "">("");
  const [topic, setTopic] = useState("");
  const [lastSeen, setLastSeen] = useState("");
  const [notify, setNotify] = useState(false);
  const [q, setQ] = useState("");

  async function load(refresh = false) {
    setLoading(true);
    try {
      const response = await fetch(refresh ? "/api/news?refresh=1" : "/api/news");
      const json = (await response.json()) as { items: NewsItem[]; checkedAt: string; errors: string[] };
      setItems(json.items || []);
      setCheckedAt(json.checkedAt);
      setErrors(json.errors || []);
    } catch {
      setErrors(["News did not load. Try again."]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const stored = localStorage.getItem(SEEN) || "";
    setLastSeen(stored);
    if (!stored) localStorage.setItem(SEEN, new Date().toISOString());
    setCountry(readWatchCountry());
    setNotify(typeof Notification !== "undefined" && Notification.permission === "granted");
    load();
    const onLocation = () => setCountry(readWatchCountry());
    window.addEventListener("yoshon-location", onLocation);
    const timer = window.setInterval(() => load(), 20 * 60 * 1000);
    return () => {
      window.removeEventListener("yoshon-location", onLocation);
      window.clearInterval(timer);
    };
  }, []);

  const visible = useMemo(() => {
    const query = q.trim().toLowerCase();
    return items.filter((item) => {
      if (country && country !== "BOTH" && item.country !== country && item.country !== "BOTH") return false;
      if (topic && !item.topics.includes(topic)) return false;
      if (query && !`${item.title} ${item.source}`.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [items, country, topic, q]);

  const fresh = visible.filter((item) => lastSeen && item.publishedAt > lastSeen);

  useEffect(() => {
    if (!notify || fresh.length === 0 || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const flagged = fresh.filter((item) => item.highSignal.length > 0).slice(0, 2);
    flagged.forEach((item) => {
      const key = `yoshon-notified-${item.id}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
      new Notification("Yoshon Tracker", { body: item.title });
    });
  }, [fresh, notify]);

  return (
    <section>
      <SearchField value={q} onChange={setQ} placeholder="Search" label="Search" />
      <p className="note plain">
        {loading ? "Checking for news." : fresh.length ? `${fresh.length} new since you last looked.` : "No new headlines since you last looked."}
      </p>
      <div className="group">
        <button className="row action-text" type="button" onClick={() => load(true)}>
          <span className="row-title">Check now</span>
        </button>
        <button
          className="row action-text"
          type="button"
          onClick={() => {
            const stamp = new Date().toISOString();
            localStorage.setItem(SEEN, stamp);
            setLastSeen(stamp);
          }}
        >
          <span className="row-title">Mark seen</span>
        </button>
        <button
          className="row action-text"
          type="button"
          onClick={async () => {
            if (typeof Notification === "undefined") return;
            const permission = await Notification.requestPermission();
            setNotify(permission === "granted");
          }}
        >
          <span className="row-title">{notify ? "Alerts on" : "Phone alerts"}</span>
        </button>
      </div>
      <Segmented
        label="Headlines"
        value={country}
        onChange={(value) => setCountry(value as WatchCountry | "")}
        options={[
          { value: "", label: "Saved" },
          { value: "US", label: "US" },
          { value: "CA", label: "Canada" },
          { value: "BOTH", label: "Both" },
        ]}
      />
      <div className="group" style={{ marginTop: 16 }}>
        <More label="More filters">
          <select className="field" value={topic} onChange={(event) => setTopic(event.target.value)}>
            {TOPICS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </More>
      </div>
      {errors.length > 0 ? <p className="note warn">{errors[0]}</p> : null}
      {!loading && visible.length === 0 ? <p className="note plain">No yoshon headlines right now.</p> : null}
      {loading && items.length === 0 ? <SkeletonRows label="Checking for news." /> : null}
      <div className="stack" style={{ marginTop: 16 }}>
        {visible.map((item, index) => {
          const isNew = Boolean(lastSeen && item.publishedAt > lastSeen);
          return (
            <article key={`${item.id}-${index}`} className="group">
              <a href={item.url} className="row align-top" target="_blank" rel="noreferrer">
                <span className={isNew ? "badge red" : "badge blue"}><Icon name="bell" size={16} filled /></span>
                <span className="row-copy">
                  {isNew ? <span className="row-status tone-chodosh">New</span> : null}
                  <span className="row-title">{item.title}</span>
                </span>
                <Icon name="chevron" size={14} />
              </a>
              <More label="Sources">
                <p>{item.source}</p>
                <p>{Number.isNaN(+new Date(item.publishedAt)) ? "Date unavailable" : new Date(item.publishedAt).toLocaleString()}</p>
                {checkedAt ? <p>Feed checked {new Date(checkedAt).toLocaleString()}.</p> : null}
              </More>
            </article>
          );
        })}
      </div>
    </section>
  );
}
