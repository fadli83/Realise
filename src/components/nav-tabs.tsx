"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type Tab = { href: string; label: string; icon: keyof typeof ICONS };

const ICONS = {
  home: "M3 11l9-8 9 8M5 10v10h14V10",
  plus: "M12 5v14M5 12h14",
  check: "M5 13l4 4L19 7",
  chart: "M5 20V11M12 20V4M19 20v-6",
  doc: "M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6",
  people: "M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-3 3-5 6-5s6 2 6 5M17 8a2.5 2.5 0 110 5M18 15c2 .5 3 2 3 4",
};

function useActive(tabs: Tab[]) {
  const path = usePathname();
  return (t: Tab) => path === t.href || (path.startsWith(t.href + "/") && !tabs.some((o) => o.href !== t.href && o.href.startsWith(t.href + "/") && path.startsWith(o.href)));
}

function Icon({ name }: { name: Tab["icon"] }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** Tabs in the header, laptop and tablet. */
export function TopNav({ tabs }: { tabs: Tab[] }) {
  const active = useActive(tabs);
  return (
    <nav aria-label="Main" className="hidden gap-0.5 md:ml-auto md:flex">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href}
          className={`flex min-h-11 items-center border-b-2 px-3.5 text-[15px] font-medium no-underline ${active(t) ? "border-teal text-teal" : "border-transparent text-mut hover:text-ink"}`}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/** Big icon bar at the bottom of the screen, phones only. */
export function BottomNav({ tabs }: { tabs: Tab[] }) {
  const active = useActive(tabs);
  if (tabs.length < 2) return null;
  return (
    <nav aria-label="Main" className="bottombar fixed inset-x-0 bottom-0 z-20 grid rounded-t-[22px] border-t border-rule bg-bg pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_-12px_rgba(70,40,160,.25)] md:hidden"
      style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
      {tabs.map((t) => (
        <Link key={t.href} href={t.href}
          className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[13px] font-semibold no-underline ${active(t) ? "text-teal" : "text-mut"}`}>
          <Icon name={t.icon} />
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
