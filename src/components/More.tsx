import { Icon } from "@/components/Icons";

export function More({ label = "More", children }: { label?: string; children: React.ReactNode }) {
  return (
    <details className="more">
      <summary>
        <span className="row-title">{label}</span>
        <Icon name="chevron" size={14} />
      </summary>
      <div className="more-body">{children}</div>
    </details>
  );
}
