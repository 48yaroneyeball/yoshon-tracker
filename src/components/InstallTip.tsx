"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

export function InstallTip() {
  const [open, setOpen] = useState(false);
  const [ios, setIos] = useState(false);
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (localStorage.getItem("yoshon-a2hs") === "1") return;
    const apple = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setIos(apple);
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
      setOpen(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    if (apple && !window.matchMedia("(display-mode: standalone)").matches) setOpen(true);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!open) return null;

  function dismiss() {
    localStorage.setItem("yoshon-a2hs", "1");
    setOpen(false);
  }

  return (
    <aside className="install-tip">
      <p>{ios ? "Add Yoshon to your home screen: tap Share, then Add to Home Screen." : "Add Yoshon to your home screen so it opens like an app."}</p>
      <div className="install-actions">
        {promptEvent ? (
          <button className="btn primary" type="button" onClick={() => void promptEvent.prompt().then(dismiss)}>Install</button>
        ) : null}
        <button className="btn" type="button" onClick={dismiss}>Not now</button>
      </div>
    </aside>
  );
}
