"use client";

import { useState } from "react";

/** Day / night switch. Day is the default. The choice is kept in a cookie so every page opens the same way. */
export function ThemeToggle({ initial }: { initial: "light" | "dark" }) {
  const [theme, setTheme] = useState(initial);
  const next = theme === "dark" ? "light" : "dark";
  const flip = () => {
    document.documentElement.dataset.theme = next;
    document.cookie = `realise_theme=${next}; path=/; max-age=31536000; samesite=lax`;
    setTheme(next);
  };
  return (
    <button type="button" onClick={flip} aria-label={next === "dark" ? "Switch to night mode" : "Switch to day mode"}
      title={next === "dark" ? "Night mode" : "Day mode"}
      className="grid h-11 w-11 flex-none cursor-pointer place-items-center rounded-full border border-rule bg-card text-ink hover:border-teal">
      {theme === "dark" ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 13.2A8.5 8.5 0 1110.8 3a7 7 0 0010.2 10.2z" />
        </svg>
      )}
    </button>
  );
}
