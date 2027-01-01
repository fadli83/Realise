"use client";

import { useEffect, useState } from "react";

const EVENT = "realise-toast";
/** Confirms a save. It lives outside the form, because a finished form often leaves the page. */
export const toast = (text: string) => window.dispatchEvent(new CustomEvent(EVENT, { detail: text }));

export function Toast() {
  const [msg, setMsg] = useState({ text: "", n: 0 });
  useEffect(() => {
    const show = (e: Event) => {
      setMsg((m) => ({ text: (e as CustomEvent<string>).detail, n: m.n + 1 }));
      // When the saved card is gone, keyboard and screen reader users continue from the heading, not the top of the page.
      setTimeout(() => { if (document.activeElement === document.body) document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true }); }, 400);
    };
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);
  useEffect(() => {
    if (!msg.text) return;
    const t = setTimeout(() => setMsg((m) => ({ ...m, text: "" })), 7000);
    return () => clearTimeout(t);
  }, [msg]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 flex justify-center md:bottom-6 print:hidden">
      {msg.text && <p key={msg.n} className="max-w-xl rounded-2xl bg-ink px-5 py-3 text-[15px] font-medium text-bg shadow-[var(--shadow)]">{msg.text}</p>}
    </div>
  );
}
