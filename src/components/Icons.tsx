export function Icon({ name, size = 24 }: { name: "scan" | "camera" | "search" | "beer" | "bell" | "book" | "check" | "alert" | "wheat"; size?: number }) {
  const props = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (name === "scan") return <svg {...props}><path d="M4 8V5h3M16 5h3v3M20 16v3h-3M7 19H4v-3M7 12h10" /></svg>;
  if (name === "camera") return <svg {...props}><path d="M4 8h3l2-2h6l2 2h3v11H4z" /><circle cx="12" cy="13" r="3.2" /></svg>;
  if (name === "search") return <svg {...props}><circle cx="11" cy="11" r="6" /><path d="M16 16l4 4" /></svg>;
  if (name === "beer") return <svg {...props}><path d="M8 3h6v18H8zM14 8h3a2 2 0 0 1 0 4h-3M9 7h4M9 11h4" /></svg>;
  if (name === "bell") return <svg {...props}><path d="M6 16V10a6 6 0 1 1 12 0v6l1.5 2h-15L6 16zM10 19a2 2 0 0 0 4 0" /></svg>;
  if (name === "book") return <svg {...props}><path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v16H7.5A2.5 2.5 0 0 0 5 21.5zM5 5.5V21" /></svg>;
  if (name === "check") return <svg {...props}><circle cx="12" cy="12" r="8" /><path d="M8.5 12.5l2.2 2.2 4.8-5" /></svg>;
  if (name === "alert") return <svg {...props}><circle cx="12" cy="12" r="8" /><path d="M12 8v5M12 16h.01" /></svg>;
  return <svg {...props}><path d="M12 21V10M12 14c-2-2-4-2-5-1M12 12c2-2 4-2 5-1M12 10c-1.5-3-1-6 0-7 1 1 1.5 4 0 7" /></svg>;
}
