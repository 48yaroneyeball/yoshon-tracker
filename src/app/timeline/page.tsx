import { LargeTitle } from "@/components/LargeTitle";
import { More } from "@/components/More";
import { getCutoffs, getTimeline } from "@/lib/db";
import { oneSentence } from "@/lib/labels";
import { seasonFacts } from "@/lib/season";

export const dynamic = "force-dynamic";

export default function TimelinePage() {
  const { events } = getTimeline();
  const { cutoffs } = getCutoffs();
  const season = seasonFacts();
  return (
    <LargeTitle title="Dates" subtitle={`New grain stays forbidden until ${season.day18_5787} outside Israel.`} back>
      <div className="group">
        <More label="More">
          <p>Passover this coming year is {season.pesach5787}. In Israel the ban ends after {season.omer5787}.</p>
          <p>Last year’s omer was {season.omer5786}. Grain rooted before that day is yoshon.</p>
        </More>
      </div>
      <div className="stack" style={{ marginTop: 16 }}>
        {events.map((event) => (
          <article key={event.title} className="group">
            <div className="article-copy">
              <p className="row-title">{event.title}</p>
              <p className="row-note">{event.date}</p>
            </div>
            <More label="Sources">
              <p>{event.summary}</p>
              <p><a href={event.url}>{event.source}</a></p>
            </More>
          </article>
        ))}
        {cutoffs.map((cutoff) => (
          <article key={cutoff.id} className="group">
            <div className="article-copy">
              <p className="row-title">{cutoff.name}</p>
              <p className="row-note">{cutoff.tentative ? "This date is not final. Treat an unconfirmed package as chodosh." : oneSentence(cutoff.status)}</p>
            </div>
            <More label="Sources">
              <p>{cutoff.rule}</p>
              {cutoff.tentative ? <p>This date is not final. If a package is not confirmed, treat it as chodosh.</p> : null}
              <p><a href={cutoff.sourceUrl}>USA cutoff chart</a></p>
            </More>
          </article>
        ))}
      </div>
    </LargeTitle>
  );
}
