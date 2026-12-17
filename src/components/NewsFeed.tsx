"use client";

import { useEffect, useMemo, useState } from "react";
import { More } from "@/components/More";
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
    return items.filter((item) => {
      if (country && country !== "BOTH" && item.country !== country && item.country !== "BOTH") return false;
      if (topic && !item.topics.includes(topic)) return false;
      return true;
    });
  }, [items, country, topic]);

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
    <section className="space-y-3">
      <p>{loading ? "Checking for news." : fresh.length ? `${fresh.length} new since you last looked.` : "No new headlines since you last looked."}</p>
      <div className="chip-row">
        <button className="btn" type="button" onClick={() => load(true)}>Check now</button>
        <button className="btn" type="button" onClick={() => {
          const stamp = new Date().toISOString();
          localStorage.setItem(SEEN, stamp);
          setLastSeen(stamp);
        }}>Mark seen</button>
        <button className="btn" type="button" onClick={async () => {
          if (typeof Notification === "undefined") return;
          const permission = await Notification.requestPermission();
          setNotify(permission === "granted");
        }}>{notify ? "Alerts on" : "Phone alerts"}</button>
      </div>
      <div className="chip-row">
        {(["", "US", "CA", "BOTH"] as const).map((option) => (
          <button key={option || "auto"} className={`btn ${country === option || (option === "" && !country) ? "primary" : ""}`} type="button" onClick={() => setCountry(option)}>
            {option === "" ? "Saved" : option === "BOTH" ? "Both" : option === "US" ? "US" : "Canada"}
          </button>
        ))}
      </div>
      <More label="More filters">
        <select className="field w-full" value={topic} onChange={(event) => setTopic(event.target.value)}>
          {TOPICS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </More>
      {errors.length > 0 && <p>{errors[0]}</p>}
      {!loading && visible.length === 0 && <p>No yoshon headlines right now.</p>}
      <div className="space-y-3">
        {visible.map((item) => {
          const isNew = Boolean(lastSeen && item.publishedAt > lastSeen);
          return (
            <article key={item.id} className="card p-4">
              {isNew && <p className="font-bold text-[var(--chodosh)]">New</p>}
              <a href={item.url} className="text-xl font-bold underline" target="_blank" rel="noreferrer">{item.title}</a>
              <More label="Sources">
                <p>{item.source}</p>
                <p>{Number.isNaN(+new Date(item.publishedAt)) ? "Date unavailable" : new Date(item.publishedAt).toLocaleString()}</p>
                {checkedAt && <p>Feed checked {new Date(checkedAt).toLocaleString()}.</p>}
              </More>
            </article>
          );
        })}
      </div>
    </section>
  );
}
