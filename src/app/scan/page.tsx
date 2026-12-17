import { Suspense } from "react";
import { Scanner } from "@/components/Scanner";

export default function ScanPage() {
  return (
    <Suspense fallback={<p>Opening the checker.</p>}>
      <Scanner />
    </Suspense>
  );
}
