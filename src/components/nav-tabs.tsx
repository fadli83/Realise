"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

export type Tab = { href: string; label: string; icon: keyof typeof ICONS };

const ICONS = {
  home: "M3 11l9-8 9 8M5 10v10h14V10",
  plus: "M12 5v14M5 12h14",
  up: "M4 20h4v-5h5v-5h5V5M14 5h4v4",
  check: "M5 13l4 4L19 7",
  chart: "M5 20V11M12 20V4M19 20v-6",
  doc: "M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6",
  layers: "M12 4l9 5-9 5-9-5zM3 14l9 5 9-5",
  scale: "M12 4v16M6 20h12M4 8h16M4 8l-2 6h5zM20 8l-2 6h5z",
  coin: "M12 3a9 9 0 100 18 9 9 0 000-18zM9 9h4.5a2 2 0 010 4H9zM9 17V9M12 13l3 4",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4",
  more: "M5 12h.01M12 12h.01M19 12h.01",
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

/** A bar along the top from the tap until the page is there, so a slow connection does not look like a missed tap. */
function Going() {
  const { pending } = useLinkStatus();
  return pending ? <span role="status" className="fixed inset-x-0 top-0 z-40 h-1 animate-pulse" style={{ background: "var(--grad)" }}><span className="sr-only">Loading</span></span> : null;
}

/** Tabs in the header, laptop and tablet. */
export function TopNav({ tabs }: { tabs: Tab[] }) {
  const active = useActive(tabs);
  return (
    <nav aria-label="Main" className="hidden gap-0.5 md:ml-auto md:flex">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} aria-current={active(t) ? "page" : undefined}
          className={`flex min-h-11 items-center border-b-2 px-2.5 text-[15px] lg:px-3 font-medium no-underline ${active(t) ? "border-teal text-teal" : "border-transparent text-mut hover:text-ink"}`}>
          {t.label}<Going />
        </Link>
      ))}
    </nav>
  );
}

/** Big icon bar at the bottom of the screen, phones only. Past five tabs, the rest sit under "More". */
export function BottomNav({ tabs }: { tabs: Tab[] }) {
  const active = useActive(tabs);
  const path = usePathname();
  if (tabs.length < 2) return null;
  const main = tabs.length > 5 ? tabs.slice(0, 4) : tabs, rest = tabs.slice(main.length);
  const cell = (on: boolean) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[13px] font-semibold no-underline ${on ? "text-teal" : "text-mut"}`;
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid rounded-t-[22px] border-t border-rule bg-bg pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_-12px_rgba(70,40,160,.25)] md:hidden print:hidden"
      style={{ gridTemplateColumns: `repeat(${main.length + (rest.length ? 1 : 0)}, minmax(0, 1fr))` }}>
      {main.map((t) => <Link key={t.href} href={t.href} aria-current={active(t) ? "page" : undefined} className={cell(active(t))}><Icon name={t.icon} />{t.label}<Going /></Link>)}
      {rest.length > 0 && (
        <details key={path} className="relative">
          <summary className={`list-none [&::-webkit-details-marker]:hidden ${cell(rest.some(active))} cursor-pointer`}><Icon name="more" />More</summary>
          <div className="absolute bottom-[calc(100%+10px)] right-3 grid w-52 rounded-2xl border border-rule bg-card p-2 shadow-[var(--shadow)]">
            {rest.map((t) => <Link key={t.href} href={t.href} className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-[16px] font-medium no-underline ${active(t) ? "bg-teal-soft text-teal" : "text-ink"}`}><Icon name={t.icon} />{t.label}<Going /></Link>)}
          </div>
        </details>
      )}
    </nav>
  );
}
