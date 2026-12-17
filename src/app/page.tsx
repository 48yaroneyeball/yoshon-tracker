import { CheckHome } from "@/components/CheckHome";
import { getDatabase } from "@/lib/db";
import { seasonFacts } from "@/lib/season";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const season = seasonFacts();
  return (
    <CheckHome
      seasonYear={getDatabase().season}
      seasonDetail={`New grain stays forbidden until ${season.day18_5787} outside Israel.`}
    />
  );
}
