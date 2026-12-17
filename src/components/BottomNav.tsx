"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/Icons";

const TABS = [
  { href: "/", label: "Check", icon: "scan" as const },
  { href: "/beers", label: "Beer", icon: "beer" as const },
  { href: "/news", label: "Alerts", icon: "bell" as const },
  { href: "/halacha", label: "Learn", icon: "book" as const },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map((tab) => {
        const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
        return (
          <Link key={tab.href} href={tab.href} data-active={active} aria-current={active ? "page" : undefined}>
            <Icon name={tab.icon} size={25} filled={active} />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
