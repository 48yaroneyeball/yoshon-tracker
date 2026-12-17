"use client";

import { useEffect } from "react";

export interface RecentCheck {
  slug: string;
  title: string;
  status: string;
  sentence: string;
  at: number;
}

const KEY = "yoshon-recent";

export function readRecent(): RecentCheck[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]") as RecentCheck[];
  } catch {
    return [];
  }
}

export function saveRecent(item: RecentCheck) {
  const next = [item, ...readRecent().filter((row) => row.slug !== item.slug)].slice(0, 8);
  localStorage.setItem(KEY, JSON.stringify(next));
}

export function RememberCheck({ slug, title, status, sentence }: Omit<RecentCheck, "at">) {
  useEffect(() => {
    saveRecent({ slug, title, status, sentence, at: Date.now() });
  }, [slug, title, status, sentence]);
  return null;
}
