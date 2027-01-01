import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Inter } from "next/font/google";
import "./globals.css";
import { getCurrentUser, homeFor } from "@/lib/session";
import { BottomNav, TopNav, type Tab } from "@/components/nav-tabs";
import { ROLE_NAME } from "@/lib/constants";
import { Logo } from "@/components/logo";
import { Toast } from "@/components/toast";
import { ThemeToggle } from "@/components/theme-toggle";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Realise 2.0 · Learning impact",
  description: "Did people apply what they learned, what changed at work, and what is it worth?",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#6d38e8" };

const RESULTS: Tab[] = [
  { href: "/impact", label: "Isolation", icon: "scale" },
  { href: "/value", label: "Value", icon: "coin" },
];
const SKILLS: Tab = { href: "/competency", label: "Competency", icon: "up" };
const TABS: Record<string, Tab[]> = {
  employee: [
    { href: "/home", label: "Home", icon: "home" },
    { href: "/submit", label: "Add", icon: "plus" },
  ],
  manager: [
    { href: "/review", label: "To review", icon: "check" },
    { href: "/my-team", label: "My team", icon: "people" },
  ],
  sponsor: [{ href: "/overview", label: "Overview", icon: "chart" }, SKILLS, ...RESULTS, { href: "/reports", label: "Reports", icon: "doc" }],
  admin: [
    { href: "/overview", label: "Overview", icon: "chart" },
    SKILLS,
    { href: "/interventions", label: "Plan", icon: "layers" },
    { href: "/tracking", label: "Tracking", icon: "check" },
    ...RESULTS,
    { href: "/checks", label: "Checks", icon: "shield" },
    { href: "/reports", label: "Reports", icon: "doc" },
    { href: "/setup", label: "Setup", icon: "people" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  const theme = (await cookies()).get("realise_theme")?.value === "dark" ? "dark" : "light";
  const tabs = user ? TABS[user.role] ?? [] : [];
  return (
    <html lang="en" data-theme={theme} className={`${inter.variable} antialiased`}>
      <body className="min-h-screen pb-[calc(4.75rem+env(safe-area-inset-bottom))] font-sans text-base leading-relaxed md:pb-0">
        <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-40 focus:rounded-xl focus:bg-card focus:px-4 focus:py-3 focus:font-semibold">Skip to content</a>
        <header className="print:hidden sticky top-0 z-10 border-b border-rule bg-bg/90 shadow-[0_1px_0_rgba(80,60,160,.04)] backdrop-blur">
          <div className="wrap flex items-center gap-x-5 py-2.5">
            <Link href={user ? homeFor(user.role) : "/who"} className="flex items-center gap-2.5 text-[19px] font-extrabold uppercase tracking-[0.04em] text-ink no-underline">
              <Logo />
              Realise
            </Link>
            <TopNav tabs={tabs} />
            <div className="ml-auto flex items-center gap-2 md:ml-0">
            <ThemeToggle initial={theme} />
            {user && (
              <Link href="/who"
                className="flex min-h-11 items-center gap-2 rounded-full border border-rule py-1 pl-1 pr-3.5 text-sm text-ink no-underline">
                <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full text-[13px] font-bold text-on-teal" style={{ background: "var(--grad)" }}>
                  {user.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                </span>
                <span className="font-medium">{user.name.split(" ")[0]}</span>
                <span className="hidden whitespace-nowrap text-mut min-[1400px]:inline">{ROLE_NAME[user.role]} ·</span><span className="text-mut">Switch<span className="sr-only"> person</span></span>
              </Link>
            )}
            </div>
          </div>
        </header>
        <div id="content" tabIndex={-1} className="outline-none">{children}</div>
        <footer className="wrap py-10 text-[13px] text-mut">
          Realise 2.0. Demo with made-up data. Passwords are shared, so do not enter real or sensitive information.
        </footer>
        <BottomNav tabs={tabs} />
        <Toast />
      </body>
    </html>
  );
}
