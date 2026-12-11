import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Inter, Libre_Caslon_Text } from "next/font/google";
import "./globals.css";
import { db } from "@/lib/db";
import { getCurrentUser, homeFor } from "@/lib/session";
import { RoleSwitcher } from "@/components/role-switcher";
import { NavTabs } from "@/components/nav-tabs";
import { Logo } from "@/components/logo";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const caslon = Libre_Caslon_Text({ variable: "--font-caslon", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "Realise · Learning impact",
  description: "Evidence that training is applied at work and what it is worth.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

const TABS = {
  employee: [
    { href: "/progress", label: "My progress" },
    { href: "/log/new", label: "Log application" },
  ],
  manager: [{ href: "/approvals", label: "Approvals" }],
  admin: [
    { href: "/admin", label: "Admin panel" },
    { href: "/insights", label: "L&D insights" },
  ],
} as const;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [user, users, participants] = await Promise.all([
    getCurrentUser(),
    db.user.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }], select: { id: true, name: true, role: true } }),
    db.commitment.count(),
  ]);
  const tabs = TABS[(user?.role ?? "employee") as keyof typeof TABS] ?? [];
  return (
    <html lang="en" className={`${inter.variable} ${caslon.variable} antialiased`}>
      <body className="min-h-screen font-sans text-base leading-relaxed">
        <header className="sticky top-0 z-10 border-b border-rule bg-bg/90 backdrop-blur">
          <div className="wrap flex flex-wrap items-center gap-x-5 gap-y-2 py-2.5">
            <Link href={user ? homeFor(user.role) : "/"} className="flex items-center gap-2.5 font-serif text-[23px] text-ink no-underline">
              <Logo />
              Realise
            </Link>
            <span className="hidden whitespace-nowrap rounded-full border border-rule px-2.5 py-0.5 text-xs text-mut sm:inline">
              Pilot · {participants} participants · 30 days
            </span>
            <NavTabs tabs={[...tabs]} />
            <RoleSwitcher users={users} currentId={user?.id ?? ""} />
          </div>
        </header>
        {children}
        <footer className="wrap py-10 text-[13px] text-mut">
          Realise pilot · role switcher stands in for sign-in until SSO (Phase 2).
        </footer>
      </body>
    </html>
  );
}
