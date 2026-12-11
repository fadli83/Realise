import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Inter } from "next/font/google";
import "./globals.css";
import { getCurrentUser, homeFor } from "@/lib/session";
import { BottomNav, TopNav, type Tab } from "@/components/nav-tabs";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Realise · Learning impact",
  description: "Evidence that training is used at work, and what it is worth.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#6d38e8" };

const TABS: Record<string, Tab[]> = {
  employee: [
    { href: "/progress", label: "Home", icon: "home" },
    { href: "/log/new", label: "Add", icon: "plus" },
  ],
  manager: [{ href: "/approvals", label: "To review", icon: "check" }],
  admin: [
    { href: "/admin", label: "Results", icon: "chart" },
    { href: "/insights", label: "Reports", icon: "doc" },
    { href: "/admin/setup", label: "Setup", icon: "people" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  const theme = (await cookies()).get("realise_theme")?.value === "dark" ? "dark" : "light";
  const tabs = TABS[user?.role ?? "employee"] ?? [];
  return (
    <html lang="en" data-theme={theme} className={`${inter.variable} antialiased`}>
      <body className="min-h-screen pb-[calc(4.75rem+env(safe-area-inset-bottom))] font-sans text-base leading-relaxed md:pb-0">
        <header className="sticky top-0 z-10 border-b border-rule bg-bg/90 shadow-[0_1px_0_rgba(80,60,160,.04)] backdrop-blur">
          <div className="wrap flex items-center gap-x-5 py-2.5">
            <Link href={user ? homeFor(user.role) : "/who"} className="flex items-center gap-2.5 text-[19px] font-extrabold uppercase tracking-[0.04em] text-ink no-underline">
              <Logo />
              Realise
            </Link>
            <TopNav tabs={tabs} />
            <div className="ml-auto flex items-center gap-2 md:ml-0">
            <ThemeToggle initial={theme} />
            {user && (
              <Link href="/who" aria-label={`Signed in as ${user.name}. Switch person`}
                className="flex min-h-11 items-center gap-2 rounded-full border border-rule py-1 pl-1 pr-3.5 text-sm text-ink no-underline">
                <span className="grid h-8 w-8 place-items-center rounded-full text-[13px] font-bold text-on-teal" style={{ background: "var(--grad)" }}>
                  {user.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                </span>
                <span className="font-medium">{user.name.split(" ")[0]}</span>
                <span className="text-mut">· Switch</span>
              </Link>
            )}
            </div>
          </div>
        </header>
        {children}
        <footer className="wrap py-10 text-[13px] text-mut">
          Realise pilot. Choosing a name stands in for sign-in until company login is added.
        </footer>
        <BottomNav tabs={tabs} />
      </body>
    </html>
  );
}
