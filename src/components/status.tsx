import { statusClass } from "@/lib/labels";
import { Icon } from "@/components/Icons";

export type Tone = "yoshon" | "check" | "chodosh";

const ICONS = { yoshon: "check", check: "calendar", chodosh: "xmark" } as const;

export function toneOf(status: string): Tone {
  const tone = statusClass(status);
  if (tone === "yoshon" || tone === "check") return tone;
  return "chodosh";
}

export function StatusBadge({ status, large = false }: { status: string; large?: boolean }) {
  const tone = toneOf(status);
  return (
    <span className={`badge ${tone}${large ? " lg" : ""}`}>
      <Icon name={ICONS[tone]} size={large ? 26 : 16} />
    </span>
  );
}

export function StatusDot({ status }: { status: string }) {
  return <span className={`dot ${toneOf(status)}`} />;
}

export function VerdictHero({
  tone,
  label,
  sentence,
  name,
  heading = false,
}: {
  tone: Tone;
  label: string;
  sentence: string;
  name?: string;
  heading?: boolean;
}) {
  const Tag = heading ? "h1" : "p";
  return (
    <div className="hero">
      <span className={`hero-mark ${tone}`}>
        <Icon name={ICONS[tone]} size={42} filled />
      </span>
      <Tag className={`hero-label tone-${tone}`}>{label}</Tag>
      {name ? <p className="hero-name">{name}</p> : null}
      <p className="hero-sentence">{sentence}</p>
    </div>
  );
}
