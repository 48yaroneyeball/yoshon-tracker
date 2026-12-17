"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icons";
import { LargeTitle } from "@/components/LargeTitle";
import { More } from "@/components/More";
import { SearchField } from "@/components/SearchField";

function Source({ href, children }: { href: string; children: string }) {
  return <a href={href}>{children}</a>;
}

export default function HalachaPage() {
  const [q, setQ] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const query = q.trim().toLowerCase();
    const next: Record<string, boolean> = {};
    rootRef.current?.querySelectorAll<HTMLElement>("[data-section]").forEach((el) => {
      const id = el.dataset.section || "";
      const text = (el.textContent || "").toLowerCase();
      next[id] = query.length > 0 && !text.includes(query);
    });
    setHidden(next);
  }, [q]);

  return (
    <LargeTitle title="Learn" subtitle="If it is not confirmed yoshon, do not use it.">
      <SearchField value={q} onChange={setQ} placeholder="Search" label="Search" />
      <div ref={rootRef}>
        <section data-section="yoshon" hidden={hidden.yoshon || undefined}>
          <h2 className="section-label">What is yoshon?</h2>
          <div className="group">
            <div className="row align-top">
              <span className="badge green"><Icon name="check" size={16} /></span>
              <p className="row-title">Yoshon is last year’s grain, so you may eat it.</p>
            </div>
            <More label="Sources">
              <p className="hebrew">וְאִם הִשְׁרִישׁוּ קֹדֶם לָעֹמֶר, הָעֹמֶר מַתִּירָן.</p>
              <p><Source href="https://www.sefaria.org/Mishnah_Challah.1.1">Mishnah Challah 1:1</Source> and <Source href="https://www.sefaria.org/Menachot.70a">Menachot 70a</Source>: if it took root before the omer, the omer permits it.</p>
            </More>
          </div>
        </section>

        <section data-section="chodosh" hidden={hidden.chodosh || undefined}>
          <h2 className="section-label">What is chodosh?</h2>
          <div className="group">
            <div className="row align-top">
              <span className="badge red"><Icon name="xmark" size={16} /></span>
              <p className="row-title">Chodosh means the grain is from the new crop, and you may not eat it yet.</p>
            </div>
            <More label="Sources">
              <p className="hebrew">וְלֶחֶם וְקָלִי וְכַרְמֶל לֹא תֹאכְלוּ עַד־עֶצֶם הַיּוֹם הַזֶּה</p>
              <p><Source href="https://www.sefaria.org/Leviticus.23.14">Vayikra 23:14</Source>: do not eat bread, parched grain, or fresh ears until that day.</p>
              <p>The five grains are wheat, barley, spelt, oats, and rye (<Source href="https://www.sefaria.org/Mishnah_Challah.1.1">Mishnah Challah 1:1</Source>).</p>
            </More>
          </div>
        </section>

        <section data-section="where" hidden={hidden.where || undefined}>
          <h2 className="section-label">Where does this apply?</h2>
          <div className="group">
            <div className="row align-top">
              <span className="badge blue"><Icon name="book" size={16} /></span>
              <p className="row-title">Chodosh is forbidden everywhere, whether a Jew or a non-Jew grew the grain.</p>
            </div>
            <More label="Sources">
              <p className="hebrew">הֶחָדָשׁ אָסוּר מִן הַתּוֹרָה בְּכָל מָקוֹם</p>
              <p><Source href="https://www.sefaria.org/Mishnah_Orlah.3.9">Mishnah Orlah 3:9</Source>: forbidden by the Torah in every place.</p>
              <p><Source href="https://www.sefaria.org/Mishneh_Torah,_Forbidden_Foods.10.2">Rambam, Forbidden Foods 10:2</Source> and <Source href="https://www.sefaria.org/Shulchan_Arukh,_Yoreh_De'ah.293.2">Shulchan Aruch, Yoreh Deah 293:2</Source>: in the Land and outside it, for grain of a Jew and of a non-Jew.</p>
            </More>
          </div>
        </section>

        <section data-section="when" hidden={hidden.when || undefined}>
          <h2 className="section-label">When is new grain allowed?</h2>
          <div className="group">
            <div className="row align-top">
              <span className="badge orange"><Icon name="calendar" size={16} /></span>
              <p className="row-title">New grain stays forbidden through the day after Passover, and one more day outside Israel.</p>
            </div>
            <More label="Sources">
              <p><Source href="https://www.sefaria.org/Shulchan_Arukh,_Yoreh_De'ah.293.1">Shulchan Aruch, Yoreh Deah 293:1</Source>: the whole of 16 Nisan is forbidden, and outside Israel the whole of 17 Nisan until the night of the 18th.</p>
              <p><Link href="/overview">This year’s dates</Link></p>
            </More>
          </div>
        </section>

        <section data-section="unsure" hidden={hidden.unsure || undefined}>
          <h2 className="section-label">What if the app is not sure?</h2>
          <div className="group">
            <div className="row align-top">
              <span className="badge red"><Icon name="alert" size={16} /></span>
              <p className="row-title">If it is not confirmed yoshon, treat it as chodosh and do not use it.</p>
            </div>
            <More label="Sources">
              <p>That follows Yoreh Deah 293: the grain stays forbidden until it is known to be yoshon.</p>
              <p><Link href="/timeline">Season dates from the published lists</Link></p>
            </More>
          </div>
        </section>

        <section data-section="leniency" hidden={hidden.leniency || undefined}>
          <div className="group" style={{ marginTop: 22 }}>
            <More label="Ask about a specific leniency">
              <p>This is not the rule this app uses.</p>
              <p>The Rema on <Source href="https://www.sefaria.org/Shulchan_Arukh,_Yoreh_De'ah.293.3">Yoreh Deah 293:3</Source> permits ordinary unidentified grain after Pesach because of a double doubt. He also says not to instruct a community whose food is mostly that grain.</p>
              <p>A footnote on Rambam, Forbidden Foods 10:2, says the Bach limits the ban to Jewish grain. Shulchan Aruch 293:2 does not. The Bach’s own words were not retrieved.</p>
              <p>Rav and Shmuel on <Source href="https://www.sefaria.org/Menachot.68a">Menachot 68a</Source> say dawn permits new grain when there is no Temple. The Shulchan Aruch does not rule that way.</p>
            </More>
          </div>
        </section>
      </div>
    </LargeTitle>
  );
}
