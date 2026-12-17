type IconName =
  | "scan"
  | "camera"
  | "search"
  | "beer"
  | "bell"
  | "book"
  | "check"
  | "alert"
  | "wheat"
  | "chevron"
  | "xmark"
  | "calendar"
  | "back";

export function Icon({ name, size = 24, filled = false }: { name: IconName; size?: number; filled?: boolean }) {
  const stroke = filled ? 2.15 : 1.7;
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: stroke,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  if (name === "scan") {
    return (
      <svg {...props}>
        <path d="M8 4.5H5.8A1.3 1.3 0 0 0 4.5 5.8V8M16 4.5h2.2a1.3 1.3 0 0 1 1.3 1.3V8M19.5 16v2.2a1.3 1.3 0 0 1-1.3 1.3H16M8 19.5H5.8a1.3 1.3 0 0 1-1.3-1.3V16" />
        <path d="M7.5 9v6M10.2 8.2v7.6M12.8 9.4v5.2M15.5 8.2v7.6" />
      </svg>
    );
  }
  if (name === "camera") {
    if (filled) {
      return (
        <svg {...props} fill="currentColor" stroke="none">
          <path fillRule="evenodd" d="M8.2 6.2 9.5 4.4h5L15.8 6.2H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8.2a2 2 0 0 1 2-2h3.2zm3.8 11.1a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" />
        </svg>
      );
    }
    return (
      <svg {...props}>
        <path d="M4.8 8.1h2.3l1.3-1.9h7.2l1.3 1.9h2.3A1.6 1.6 0 0 1 20.8 9.7v8.2a1.6 1.6 0 0 1-1.6 1.6H4.8a1.6 1.6 0 0 1-1.6-1.6V9.7a1.6 1.6 0 0 1 1.6-1.6z" />
        <circle cx="12" cy="13.2" r="3.1" />
      </svg>
    );
  }
  if (name === "search") {
    return (
      <svg {...props}>
        <circle cx="10.8" cy="10.8" r="5.6" />
        <path d="M15.1 15.1 19.2 19.2" />
      </svg>
    );
  }
  if (name === "beer") {
    if (filled) {
      return (
        <svg {...props} fill="currentColor" stroke="none">
          <path d="M7.8 3.3h6.3c.55 0 1 .45 1 1V20a1.25 1.25 0 0 1-1.25 1.25H8.05A1.25 1.25 0 0 1 6.8 20V4.3c0-.55.45-1 1-1z" />
          <path fillRule="evenodd" d="M15 7.5h2.15a2.25 2.25 0 0 1 0 4.5H15V10.6h1.7a.85.85 0 0 0 0-1.7H15V7.5z" />
        </svg>
      );
    }
    return (
      <svg {...props}>
        <path d="M8.2 3.6h5.6c.5 0 .9.4.9.9V20a1 1 0 0 1-1 1H8.3a1 1 0 0 1-1-1V4.5c0-.5.4-.9.9-.9z" />
        <path d="M14.7 8h2.3a2 2 0 0 1 0 4h-2.3" />
        <path d="M9.3 7.4h3.2M9.3 10.2h3.2" />
      </svg>
    );
  }
  if (name === "bell") {
    if (filled) {
      return (
        <svg {...props} fill="currentColor" stroke="none">
          <path d="M12 3.1a5.4 5.4 0 0 1 5.4 5.4v3.9l1.15 2a1.15 1.15 0 0 1-1 1.75H6.45a1.15 1.15 0 0 1-1-1.75l1.15-2V8.5A5.4 5.4 0 0 1 12 3.1z" />
          <path d="M9.6 17.6a2.4 2.4 0 0 0 4.8 0H9.6z" />
        </svg>
      );
    }
    return (
      <svg {...props}>
        <path d="M6.4 16.2V10a5.6 5.6 0 1 1 11.2 0v6.2l1.2 1.7H5.2l1.2-1.7z" />
        <path d="M10 18.6a2 2 0 0 0 4 0" />
      </svg>
    );
  }
  if (name === "book") {
    if (filled) {
      return (
        <svg {...props} fill="currentColor" stroke="none">
          <path fillRule="evenodd" d="M6.2 4.4A2 2 0 0 1 8.2 2.4H19.2v16.1H8.3a2.2 2.2 0 0 0-2.1 2.1V4.4zm2.3-.4h9.2v12.6H8.6c-.5 0-1 .1-1.4.3V4.5c0-.3.1-.5.3-.5z" />
        </svg>
      );
    }
    return (
      <svg {...props}>
        <path d="M6 5.2A2.2 2.2 0 0 1 8.2 3H19v15.2H8.2A2.2 2.2 0 0 0 6 20.4V5.2z" />
        <path d="M6 5.2v15.2" />
      </svg>
    );
  }
  if (name === "check") {
    return (
      <svg {...props} strokeWidth={filled ? 2.4 : 1.9}>
        <path d="M5.2 12.4 9.6 16.8 18.8 7.4" />
      </svg>
    );
  }
  if (name === "xmark") {
    return (
      <svg {...props} strokeWidth={filled ? 2.4 : 1.9}>
        <path d="M7 7l10 10M17 7 7 17" />
      </svg>
    );
  }
  if (name === "calendar") {
    return (
      <svg {...props}>
        <rect x="4.2" y="5.2" width="15.6" height="14.2" rx="2" />
        <path d="M8 3.6v3.2M16 3.6v3.2M4.2 9.6h15.6" />
      </svg>
    );
  }
  if (name === "chevron") {
    return (
      <svg {...props} strokeWidth={2.2}>
        <path d="M9 5.6 15.2 12 9 18.4" />
      </svg>
    );
  }
  if (name === "back") {
    return (
      <svg {...props} strokeWidth={2.2}>
        <path d="M14.8 5.2 8 12l6.8 6.8" />
      </svg>
    );
  }
  if (name === "alert") {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v5M12 16.2h.01" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <path d="M12 20.5V10" />
      <path d="M12 16.2c-2.3-.4-4-1.6-4.4-3.4 2 .3 3.4 1.4 4.4 3.4z" />
      <path d="M12 16.2c2.3-.4 4-1.6 4.4-3.4-2 .3-3.4 1.4-4.4 3.4z" />
      <path d="M12 13.4c-2-.5-3.5-1.7-3.8-3.3 1.8.3 3 1.3 3.8 3.3z" />
      <path d="M12 13.4c2-.5 3.5-1.7 3.8-3.3-1.8.3-3 1.3-3.8 3.3z" />
      <path d="M12 10.6c-1.6-.5-2.8-1.6-3-3 1.4.3 2.4 1.2 3 3z" />
      <path d="M12 10.6c1.6-.5 2.8-1.6 3-3-1.4.3-2.4 1.2-3 3z" />
    </svg>
  );
}
