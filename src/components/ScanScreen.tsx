"use client";

import { useSearchParams } from "next/navigation";
import { Scanner } from "@/components/Scanner";

export function ScanScreen() {
  const mode = useSearchParams().get("mode");
  return <Scanner mode={mode} />;
}
