"use client";

import { useState } from "react";
import { cutoffDate } from "@/lib/labels";

export function DateCheck({ cutoffLabel }: { cutoffLabel: string }) {
  const limit = cutoffDate(cutoffLabel);
  const [value, setValue] = useState("");
  if (!limit) return null;
  const early = value !== "" && value <= limit;
  const answer = value ? (early ? "Yes. That date is yoshon." : "No. That date is too late. Do not use it.") : "";
  return (
    <div className="group date-check">
      <p className="cutoff">Yoshon if the date is on or before {cutoffLabel.replace(/^on or before /i, "")}</p>
      <label className="date-field">
        Date on the box
        <input type="date" value={value} onChange={(event) => setValue(event.target.value)} />
      </label>
      {answer ? <p className={early ? "answer yes" : "answer no"}>{answer}</p> : null}
    </div>
  );
}
