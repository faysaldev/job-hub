"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, Plus } from "lucide-react";
import Logo from "@/src/components/common/Logo";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/hooks/useAuth";
import { activeHref, SITE_LINKS } from "@/src/lib/siteLinks";
import { signUpPath } from "@/src/lib/signIn";
import { homeFor } from "@/src/lib/roles";
import { useGetHeaderStatsQuery } from "@/src/redux/features/generals/generalsApi";

/** Only signed-in people need the account menu, so visitors do not download it. */
const AccountMenu = dynamic(() => import("@/src/components/common/AccountMenu"), { ssr: false, loading: () => <span className="h-10.5 w-16 rounded-full border border-line bg-gray-50" /> });

/** Loaded when somebody reaches for the menu button. */
const loadMenu = () => import("@/src/components/common/PhoneMenu");
const PhoneMenu = dynamic(loadMenu, { ssr: false });

/** The header of the public pages. Workspaces have their own bar, in WorkspaceShell. */
export default function Header() {
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false), [menuUsed, setMenuUsed] = useState(false), opener = useRef<HTMLButtonElement>(null);
  const { data: stats } = useGetHeaderStatsQuery(undefined, { skip: !isAuthenticated });
  const dashboard = homeFor(user?.role);
  const dashboardLabel = user?.role === "admin" ? "Admin portal" : "Dashboard";
  const unread = stats?.unreadNotificationsCount ?? 0;
  const active = activeHref(pathname.replace(/^\/company\//, "/companies/").replace(/^\/pricing$/, "/employers").replace(/^\/applied-.*/, "/job"), SITE_LINKS.map((link) => link.href));
  const recruiter = user?.role === "recruiter";

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  return (
    <header className="sticky top-0 z-45 border-b border-line bg-white">
      <a href="#main-content" className="skip-to-content">Skip to main content</a>
      <div className={"jh-container flex h-(--jh-header) items-center justify-between gap-5"}>
        <Logo />

        <nav className="hidden items-center gap-6.5 lg:flex" aria-label="Main navigation">
          {SITE_LINKS.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={active === href ? "page" : undefined}
              className="inline-flex min-h-11 items-center whitespace-nowrap text-nav font-bold text-gray-700 transition-colors hover:text-brand-700 aria-[current=page]:text-brand-700">
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <Button asChild variant="outline" size="icon" className="relative max-lg:hidden">
                <Link href="/notifications" aria-label={unread ? `${unread} unread notifications` : "Notifications"}>
                  <Bell aria-hidden="true" />
                  {unread > 0 && <span className="absolute right-0 top-0 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-destructive px-1 text-xs leading-none font-semibold text-white">{unread > 99 ? "99+" : unread}</span>}
                </Link>
              </Button>
              {recruiter && <Button asChild><Link href="/recruiter/create-job"><Plus /> Post a job</Link></Button>}
              <span className="max-lg:hidden"><AccountMenu dashboard={dashboard} dashboardLabel={dashboardLabel} /></span>
            </>
          ) : (
            <>
              <Button asChild variant="outline" className="max-lg:hidden"><Link href="/sign-in">Sign in</Link></Button>
              <Button asChild><Link href={signUpPath("recruiter", "/recruiter/create-job")}>Post a job</Link></Button>
            </>
          )}
          <Button ref={opener} variant="outline" size="icon" className="lg:hidden" aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={menuOpen} onPointerEnter={loadMenu} onFocus={loadMenu} onClick={() => { setMenuUsed(true); setMenuOpen(true); }}><Menu /></Button>
        </div>
        {menuUsed && <PhoneMenu open={menuOpen} onOpenChange={setMenuOpen} opener={opener} active={active} unread={unread} dashboard={dashboard} dashboardLabel={dashboardLabel} />}
      </div>
    </header>
  );
}
