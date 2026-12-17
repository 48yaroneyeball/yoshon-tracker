"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icons";

function dragSheet(event: React.PointerEvent<HTMLDivElement>, onClose: () => void) {
  const found = event.currentTarget.closest(".sheet");
  if (!(found instanceof HTMLElement)) return;
  const panel: HTMLElement = found;
  const startY = event.clientY;
  const handle = event.currentTarget;
  handle.setPointerCapture(event.pointerId);
  panel.style.transition = "none";

  function move(ev: PointerEvent) {
    const dy = Math.max(0, ev.clientY - startY);
    panel.style.transform = `translateX(-50%) translateY(${dy}px)`;
  }
  function end(ev: PointerEvent) {
    handle.removeEventListener("pointermove", move);
    handle.removeEventListener("pointerup", end);
    handle.removeEventListener("pointercancel", end);
    const dy = ev.clientY - startY;
    panel.style.transition = "transform 0.4s cubic-bezier(0.32, 0.72, 0, 1)";
    if (dy > 88) {
      panel.style.transform = "translateX(-50%) translateY(105%)";
      onClose();
      return;
    }
    panel.style.transform = "translateX(-50%) translateY(0)";
  }
  handle.addEventListener("pointermove", move);
  handle.addEventListener("pointerup", end);
  handle.addEventListener("pointercancel", end);
}

export function Sheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [rendered, setRendered] = useState(open);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      let inner = 0;
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setActive(true));
      });
      return () => {
        cancelAnimationFrame(outer);
        cancelAnimationFrame(inner);
      };
    }
    setActive(false);
    const timeout = window.setTimeout(() => setRendered(false), 400);
    return () => window.clearTimeout(timeout);
  }, [open]);

  useEffect(() => {
    if (!rendered) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [rendered, onClose]);

  if (!rendered) return null;

  return (
    <div className={active ? "sheet-root is-open" : "sheet-root"}>
      <button type="button" className="sheet-backdrop" aria-label="Close" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="grabber-hit" onPointerDown={(event) => dragSheet(event, onClose)}>
          <span className="grabber" />
        </div>
        <div className="sheet-bar">
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <Icon name="xmark" size={18} />
          </button>
          <h2>{title}</h2>
          <span className="icon-btn ghost" />
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}
