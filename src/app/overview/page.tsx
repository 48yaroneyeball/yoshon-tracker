import Link from "next/link";
import { LargeTitle } from "@/components/LargeTitle";
import { More } from "@/components/More";
import { seasonFacts } from "@/lib/season";

export const dynamic = "force-dynamic";

export default function OverviewPage() {
  const season = seasonFacts();
  return (
    <LargeTitle title="This year" subtitle={`New grain from after Passover ${season.pesach5786} stays forbidden until Passover ${season.pesach5787}.`} back>
      <div className="group">
        <More label="More">
          <p>Today is {season.todayHebrew}. The ban lifts at the end of {season.omer5787} in Israel, and at the start of {season.day18_5787} outside Israel.</p>
          <p>Winter wheat, spelt, and rye on the US chart are yoshon because they rooted before Passover. Spring wheat, oats, and barley are not.</p>
          <p>Canada uses its own flour and cereal dates. No Canadian beer is on the current list.</p>
          <p><Link href="/halacha">The rule</Link> · <Link href="/timeline">The dated notices</Link></p>
        </More>
      </div>
    </LargeTitle>
  );
}
