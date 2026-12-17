import Link from "next/link";
import { notFound } from "next/navigation";
import { DateCheck } from "@/components/DateCheck";
import { LargeTitle } from "@/components/LargeTitle";
import { More } from "@/components/More";
import { RememberCheck } from "@/components/RememberCheck";
import { toneOf, VerdictHero } from "@/components/status";
import { getProduct } from "@/lib/db";
import { oneSentence, presentedStatus, productTitle, statusLabel } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(decodeURIComponent(slug));
  if (!product) notFound();
  const shown = presentedStatus(product.status, product.crossChecks);
  const sentence = oneSentence(shown, product.cutoffLabel, product.conditions);
  const title = productTitle(product.brand, product.name);
  return (
    <LargeTitle title={title} inline back>
      <RememberCheck slug={product.slug} title={title} status={shown} sentence={sentence} />
      <VerdictHero tone={toneOf(shown)} label={statusLabel(shown)} name={title} sentence={sentence} heading />
      {shown === "yoshon_before_code" ? <DateCheck cutoffLabel={product.cutoffLabel || product.rule} /> : null}
      <div className="group" style={{ marginTop: 16 }}>
        <More label="Sources">
          <p>{product.rule}</p>
          {product.codeHint ? <p>{product.codeHint}</p> : null}
          {product.conditions ? <p>{product.conditions}</p> : null}
          {product.archivedReason ? <p>{product.archivedReason}</p> : null}
          <p><a href={product.sourceUrl}>{product.primarySource}</a></p>
          <p>Checked {product.lastVerified}.</p>
          <ul>
            {product.crossChecks.map((check) => (
              <li key={check.source}>{check.source}: {check.note}</li>
            ))}
          </ul>
        </More>
      </div>
      <Link className="btn primary wide" href="/scan">Check another</Link>
    </LargeTitle>
  );
}
