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
    <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-[#f7f1e7]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between">
        <Link href="/" className="flex items-baseline gap-3">
          <span className="serif text-2xl tracking-tight">Yoshon Tracker</span>
          <span className="text-sm text-[var(--muted)]">5787 · US & Canada</span>
        </Link>
        <nav className="flex gap-1 overflow-x-auto pb-1">
          {LINKS.map(([href, label]) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link key={href} href={href} data-active={active} className="navlink text-sm">
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
