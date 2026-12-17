import Link from "next/link";
import { notFound } from "next/navigation";
import { DateCheck } from "@/components/DateCheck";
import { More } from "@/components/More";
import { RememberCheck } from "@/components/RememberCheck";
import { getProduct } from "@/lib/db";
import { oneSentence, presentedStatus, productTitle, statusClass, statusLabel } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(decodeURIComponent(slug));
  if (!product) notFound();
  const shown = presentedStatus(product.status, product.crossChecks);
  const sentence = oneSentence(shown, product.cutoffLabel, product.conditions);
  const title = productTitle(product.brand, product.name);
  return (
    <article className="space-y-3">
      <RememberCheck slug={product.slug} title={title} status={shown} sentence={sentence} />
      <div className={`verdict ${statusClass(shown)}`}>
        <strong>{statusLabel(shown)}</strong>
        <p>{title}</p>
        <p>{sentence}</p>
        {shown === "yoshon_before_code" && <DateCheck cutoffLabel={product.cutoffLabel || product.rule} />}
      </div>
      <More label="Sources">
        <p>{product.rule}</p>
        {product.codeHint && <p>{product.codeHint}</p>}
        {product.conditions && <p>{product.conditions}</p>}
        {product.archivedReason && <p>{product.archivedReason}</p>}
        <p><a className="underline" href={product.sourceUrl}>{product.primarySource}</a></p>
        <p>Checked {product.lastVerified}.</p>
        <ul className="mt-2 space-y-2">
          {product.crossChecks.map((check) => (
            <li key={check.source}>{check.source}: {check.note}</li>
          ))}
        </ul>
      </More>
      <Link className="action secondary" href="/scan">Check another</Link>
    </article>
  );
}
