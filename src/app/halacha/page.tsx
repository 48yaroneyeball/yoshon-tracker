import Link from "next/link";
import { More } from "@/components/More";

function Source({ href, children }: { href: string; children: string }) {
  return <a className="underline" href={href}>{children}</a>;
}

export default function HalachaPage() {
  return (
    <article className="space-y-6">
      <h1 className="serif text-4xl">Learn</h1>
      <p>If it is not confirmed yoshon, do not use it.</p>

      <section>
        <h2 className="serif text-2xl">What is yoshon?</h2>
        <p>Yoshon is last year’s grain, so you may eat it.</p>
        <More label="Sources">
          <p className="hebrew">וְאִם הִשְׁרִישׁוּ קֹדֶם לָעֹמֶר, הָעֹמֶר מַתִּירָן.</p>
          <p><Source href="https://www.sefaria.org/Mishnah_Challah.1.1">Mishnah Challah 1:1</Source> and <Source href="https://www.sefaria.org/Menachot.70a">Menachot 70a</Source>: if it took root before the omer, the omer permits it.</p>
        </More>
      </section>

      <section>
        <h2 className="serif text-2xl">What is chodosh?</h2>
        <p>Chodosh means the grain is from the new crop, and you may not eat it yet.</p>
        <More label="Sources">
          <p className="hebrew">וְלֶחֶם וְקָלִי וְכַרְמֶל לֹא תֹאכְלוּ עַד־עֶצֶם הַיּוֹם הַזֶּה</p>
          <p><Source href="https://www.sefaria.org/Leviticus.23.14">Vayikra 23:14</Source>: do not eat bread, parched grain, or fresh ears until that day.</p>
          <p>The five grains are wheat, barley, spelt, oats, and rye (<Source href="https://www.sefaria.org/Mishnah_Challah.1.1">Mishnah Challah 1:1</Source>).</p>
        </More>
      </section>

      <section>
        <h2 className="serif text-2xl">Where does this apply?</h2>
        <p>Chodosh is forbidden everywhere, whether a Jew or a non-Jew grew the grain.</p>
        <More label="Sources">
          <p className="hebrew">הֶחָדָשׁ אָסוּר מִן הַתּוֹרָה בְּכָל מָקוֹם</p>
          <p><Source href="https://www.sefaria.org/Mishnah_Orlah.3.9">Mishnah Orlah 3:9</Source>: forbidden by the Torah in every place.</p>
          <p><Source href="https://www.sefaria.org/Mishneh_Torah,_Forbidden_Foods.10.2">Rambam, Forbidden Foods 10:2</Source> and <Source href="https://www.sefaria.org/Shulchan_Arukh,_Yoreh_De'ah.293.2">Shulchan Aruch, Yoreh Deah 293:2</Source>: in the Land and outside it, for grain of a Jew and of a non-Jew.</p>
        </More>
      </section>

      <section>
        <h2 className="serif text-2xl">When is new grain allowed?</h2>
        <p>New grain stays forbidden through the day after Passover, and one more day outside Israel.</p>
        <More label="Sources">
          <p><Source href="https://www.sefaria.org/Shulchan_Arukh,_Yoreh_De'ah.293.1">Shulchan Aruch, Yoreh Deah 293:1</Source>: the whole of 16 Nisan is forbidden, and outside Israel the whole of 17 Nisan until the night of the 18th.</p>
          <p><Link className="underline" href="/overview">This year’s dates</Link></p>
        </More>
      </section>

      <section>
        <h2 className="serif text-2xl">What if the app is not sure?</h2>
        <p>If it is not confirmed yoshon, treat it as chodosh and do not use it.</p>
        <More label="Sources">
          <p>That follows Yoreh Deah 293: the grain stays forbidden until it is known to be yoshon.</p>
          <p><Link className="underline" href="/timeline">Season dates from the published lists</Link></p>
        </More>
      </section>

      <details className="more">
        <summary>Ask about a specific leniency</summary>
        <div className="more-body">
          <p>This is not the rule this app uses.</p>
          <p>The Rema on <Source href="https://www.sefaria.org/Shulchan_Arukh,_Yoreh_De'ah.293.3">Yoreh Deah 293:3</Source> permits ordinary unidentified grain after Pesach because of a double doubt. He also says not to instruct a community whose food is mostly that grain.</p>
          <p>A footnote on Rambam, Forbidden Foods 10:2, says the Bach limits the ban to Jewish grain. Shulchan Aruch 293:2 does not. The Bach’s own words were not retrieved.</p>
          <p>Rav and Shmuel on <Source href="https://www.sefaria.org/Menachot.68a">Menachot 68a</Source> say dawn permits new grain when there is no Temple. The Shulchan Aruch does not rule that way.</p>
        </div>
      </details>
    </article>
  );
}
