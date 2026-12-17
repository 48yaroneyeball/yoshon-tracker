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
    <div className="space-y-4">
      <h1 className="serif text-4xl">Dates</h1>
      <p>New grain stays forbidden until {season.day18_5787} outside Israel.</p>
      <More label="More">
        <p>Passover this coming year is {season.pesach5787}. In Israel the ban ends after {season.omer5787}.</p>
        <p>Last year’s omer was {season.omer5786}. Grain rooted before that day is yoshon.</p>
      </More>
      {events.map((event) => (
        <article key={event.title} className="card p-4">
          <p className="font-bold">{event.title}</p>
          <p>{event.date}</p>
          <More label="Sources">
            <p>{event.summary}</p>
            <p><a className="underline" href={event.url}>{event.source}</a></p>
          </More>
        </article>
      ))}
      {cutoffs.map((cutoff) => (
        <article key={cutoff.id} className="card p-4">
          <p className="font-bold">{cutoff.name}</p>
          <p>{cutoff.tentative ? "This date is not final. Treat an unconfirmed package as chodosh." : oneSentence(cutoff.status)}</p>
          <More label="Sources">
            <p>{cutoff.rule}</p>
            {cutoff.tentative && <p>This date is not final. If a package is not confirmed, treat it as chodosh.</p>}
            <p><a className="underline" href={cutoff.sourceUrl}>USA cutoff chart</a></p>
          </More>
        </article>
      ))}
    </div>
  );
}
