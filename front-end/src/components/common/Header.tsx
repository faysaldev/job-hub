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

export default function Header({ wide = false }: { wide?: boolean }) {
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false), [menuUsed, setMenuUsed] = useState(false), opener = useRef<HTMLButtonElement>(null);
  const { data: stats } = useGetHeaderStatsQuery(undefined, { skip: !isAuthenticated });
  const dashboard = homeFor(user?.role);
  const dashboardLabel = user?.role === "admin" ? "Admin portal" : "Dashboard";
  const unread = stats?.unreadNotificationsCount ?? 0;
  const active = activeHref(pathname, SITE_LINKS.map((link) => link.href));
  const recruiter = user?.role === "recruiter";

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  return (
    <header className="sticky top-0 z-45 border-b border-line bg-white/90 backdrop-blur-md">
      <a href="#main-content" className="skip-to-content">Skip to main content</a>
      <div className={`flex h-(--jh-header) items-center justify-between gap-6 ${wide ? "px-4 sm:px-6" : "jh-container"}`}>
        <div className="lg:flex-1"><Logo /></div>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {SITE_LINKS.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={active === href ? "page" : undefined}
              className="whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-gray-100 hover:text-ink aria-[current=page]:text-brand">
              {label}
            </Link>
          ))}
        </nav>

        <div className="hidden flex-1 items-center justify-end gap-2 lg:flex">
          {isAuthenticated ? (
            <>
              <Button asChild variant="ghost" size="icon" className="relative">
                <Link href="/notifications" aria-label={unread ? `${unread} unread notifications` : "Notifications"}>
                  <Bell aria-hidden="true" />
                  {unread > 0 && <span className="absolute right-0 top-0 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-destructive px-1 text-xs leading-none font-semibold text-white">{unread > 99 ? "99+" : unread}</span>}
                </Link>
              </Button>
              {recruiter && <Button asChild size="sm"><Link href="/recruiter/create-job"><Plus /> Post Job</Link></Button>}
              <AccountMenu dashboard={dashboard} dashboardLabel={dashboardLabel} />
            </>
          ) : (
            <>
              <Button asChild variant="ghost"><Link href="/sign-in">Sign In</Link></Button>
              <Button asChild><Link href={signUpPath("recruiter", "/recruiter/create-job")}>Post a Job</Link></Button>
            </>
          )}
        </div>

        <Button ref={opener} variant="ghost" size="icon" className="-mr-2 lg:hidden" aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={menuOpen} onPointerEnter={loadMenu} onFocus={loadMenu} onClick={() => { setMenuUsed(true); setMenuOpen(true); }}><Menu className="size-6" /></Button>
        {menuUsed && <PhoneMenu open={menuOpen} onOpenChange={setMenuOpen} opener={opener} active={active} unread={unread} dashboard={dashboard} dashboardLabel={dashboardLabel} />}
      </div>
    </header>
  );
}
