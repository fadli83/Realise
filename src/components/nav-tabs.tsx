"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavTabs({ tabs }: { tabs: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav className="order-3 -mb-2.5 flex w-full gap-0.5 overflow-x-auto md:order-none md:ml-auto md:w-auto">
      {tabs.map((t) => {
        const on = path === t.href || (t.href !== "/" && path.startsWith(t.href.split("/").slice(0, 2).join("/")));
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`flex min-h-11 flex-none items-center border-b-2 px-3.5 text-[15px] font-medium no-underline ${on ? "border-teal text-teal" : "border-transparent text-mut hover:text-ink"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
