"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icons";

export function LargeTitle({
  title,
  subtitle,
  children,
  back = false,
  inline = false,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  back?: boolean;
  inline?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (inline) return;
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setCompact(!entry.isIntersecting), {
      rootMargin: "-52px 0px 0px 0px",
      threshold: 0,
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [inline]);

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }

  return (
    <>
      <header className={`topbar${inline ? " is-inline" : ""}${compact ? " is-compact" : ""}`}>
        {back ? (
          <button type="button" className="back-btn" aria-label="Back" onClick={goBack}>
            <Icon name="back" size={22} />
          </button>
        ) : null}
        <p className="topbar-title">{title}</p>
      </header>
      {inline ? null : (
        <div className="title-block" ref={ref}>
          <h1 className="large-title">{title}</h1>
          {subtitle ? <p className="subtitle">{subtitle}</p> : null}
        </div>
      )}
      {children}
    </>
  );
}
