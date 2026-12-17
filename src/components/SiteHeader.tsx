"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/", "Feed"],
  ["/products", "Products"],
  ["/beers", "Beers"],
  ["/scan", "Scan"],
  ["/timeline", "Timeline"],
  ["/halacha", "Halacha"],
  ["/overview", "Overview"],
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header style={{ position: "sticky", top: 0, zIndex: 20, background: "var(--bar)", backdropFilter: "blur(20px)", borderBottom: "0.5px solid var(--separator)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between", padding: "12px 16px" }}>
        <Link href="/" style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" }}>
          Yoshon Tracker <span style={{ fontSize: 13, fontWeight: 500, color: "var(--secondary)" }}>5787 · US & Canada</span>
        </Link>
        <nav style={{ display: "flex", gap: 4, overflowX: "auto" }}>
          {LINKS.map(([href, label]) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                data-active={active}
                style={{
                  minHeight: 44,
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "0 10px",
                  borderRadius: 10,
                  fontSize: 14,
                  fontWeight: 600,
                  color: active ? "#fff" : "var(--label)",
                  background: active ? "var(--blue)" : "transparent",
                }}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
