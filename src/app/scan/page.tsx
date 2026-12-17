import { Suspense } from "react";
import { ScanScreen } from "@/components/ScanScreen";

export default function ScanPage() {
  return (
    <Suspense fallback={<p className="note">Opening the checker.</p>}>
      <ScanScreen />
    </Suspense>
  );
}
