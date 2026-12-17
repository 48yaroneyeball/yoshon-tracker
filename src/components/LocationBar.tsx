"use client";

import { useEffect, useState } from "react";
import { Segmented } from "@/components/Segmented";

export type WatchCountry = "US" | "CA" | "BOTH";

const KEY = "yoshon-country";
const SOURCE = "yoshon-country-source";

export function readWatchCountry(): WatchCountry {
  if (typeof window === "undefined") return "BOTH";
  const value = localStorage.getItem(KEY);
  return value === "US" || value === "CA" || value === "BOTH" ? value : "BOTH";
}

export function LocationBar() {
  const [country, setCountry] = useState<WatchCountry>("BOTH");

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    const source = localStorage.getItem(SOURCE);
    if (saved === "US" || saved === "CA" || saved === "BOTH") {
      setCountry(saved);
      if (source === "manual") return;
    }
    let cancelled = false;
    const apply = (next: WatchCountry, how: string) => {
      if (cancelled || localStorage.getItem(SOURCE) === "manual") return;
      localStorage.setItem(KEY, next);
      localStorage.setItem(SOURCE, how);
      setCountry(next);
      window.dispatchEvent(new Event("yoshon-location"));
    };
    const ip = () => {
      fetch("/api/geo")
        .then((response) => response.json())
        .then((json: { country?: "US" | "CA" | null }) => {
          apply(json.country || "BOTH", "ip");
        })
        .catch(() => apply("BOTH", "ip"));
    };
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          fetch(`/api/geo?lat=${latitude}&lon=${longitude}`)
            .then((response) => response.json())
            .then((json: { country?: "US" | "CA" | null }) => {
              if (json.country) apply(json.country, "geo");
              else ip();
            })
            .catch(ip);
        },
        ip,
        { timeout: 8000, maximumAge: 60 * 60 * 1000 },
      );
    } else ip();
    return () => {
      cancelled = true;
    };
  }, []);

  function choose(next: string) {
    if (next !== "US" && next !== "CA" && next !== "BOTH") return;
    localStorage.setItem(KEY, next);
    localStorage.setItem(SOURCE, "manual");
    setCountry(next);
    window.dispatchEvent(new Event("yoshon-location"));
  }

  return (
    <Segmented
      label="Store country"
      value={country}
      onChange={choose}
      options={[
        { value: "US", label: "United States" },
        { value: "CA", label: "Canada" },
        { value: "BOTH", label: "Both" },
      ]}
    />
  );
}
