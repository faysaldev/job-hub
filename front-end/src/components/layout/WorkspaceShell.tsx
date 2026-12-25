"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Plus, Search, X } from "lucide-react";
import { Content as MenuPanel } from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";
import AccountMenu from "@/src/components/common/AccountMenu";
import Avatar from "@/src/components/common/Avatar";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import Logo from "@/src/components/common/Logo";
import { WorkspaceLoading } from "@/src/components/feedback/LoadingStates";
import SideMenu from "@/src/components/layout/SideMenu";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogClose, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger } from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { useAuth } from "@/src/hooks/useAuth";
import { useRequireAccount } from "@/src/hooks/useRequireAccount";
import { WORKSPACES } from "@/src/lib/navigation";
import { homeFor } from "@/src/lib/roles";
import { activeHref } from "@/src/lib/siteLinks";
import { useGetHeaderStatsQuery } from "@/src/redux/features/generals/generalsApi";

/** The frame of every signed-in page: the menu on the left, a bar with search and account, and on phones five tabs at the bottom. */
export default function WorkspaceShell({ role, children }: { role: "recruiter" | "seeker" | "admin"; children: ReactNode }) {
  const allowed = useRequireAccount(role), pathname = usePathname(), { user } = useAuth();
  const { data: stats } = useGetHeaderStatsQuery(undefined, { skip: !allowed });
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname]);
  if (!allowed) return <WorkspaceLoading />;
  const { title, label, groups, tabs, search } = WORKSPACES[role], dark = role === "admin", unread = stats?.unreadNotificationsCount ?? 0;
  const active = activeHref(pathname, tabs.map((tab) => tab.href));
  const company = stats?.menu?.company, menu = <>{company && <Link href="/recruiter/company" onClick={() => setOpen(false)} className="mb-4.5 flex items-center gap-3 rounded-xl border border-line p-2.5 transition-colors hover:border-line-strong"><CompanyLogo name={company.name} src={company.logo} className="size-9" />
      <span className="min-w-0"><span className="block truncate text-sm font-bold text-ink">{company.name}</span><span className="block truncate text-note text-ink-soft">{company.plan} plan</span></span></Link>}
    {role === "recruiter" && <Button asChild className="mb-4.5 w-full"><Link href="/recruiter/create-job"><Plus /> Post a job</Link></Button>}
    <SideMenu groups={groups} dark={dark} counts={{ "/job/saved": stats?.savedJobsCount, "/job-seeker/applications": stats?.menu?.applications, "/job-seeker/interviews": stats?.menu?.interviews, "/job-seeker/messages": stats?.menu?.messages, "/job-seeker/offers": stats?.menu?.offers,
      "/recruiter/applicants": stats?.menu?.applicants, "/recruiter/interview-schedule": stats?.menu?.interviews, "/recruiter/messages": stats?.menu?.messages,
      "/admin/companies": stats?.menu?.companies, "/admin/reviews": stats?.menu?.reviews, "/admin/reports": stats?.menu?.reports, "/admin/support": stats?.menu?.support }} onNavigate={() => setOpen(false)} /></>;
  return (
    <div className="jobhub-workspace flex min-h-screen bg-canvas">
      <a href="#main-content" className="skip-to-content">Skip to main content</a>
      <aside aria-label={`${label} workspace navigation`} className={cn("sticky top-0 hidden h-screen w-64 shrink-0 overflow-y-auto border-r px-3.5 pt-5 pb-10 lg:block", dark ? "border-ink bg-ink" : "border-line bg-white")}>
        <div className="px-2.5 pt-1 pb-6"><Logo light={dark} /></div>
        {menu}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-45 flex h-(--jh-bar) shrink-0 items-center justify-between gap-4 border-b border-line bg-white px-4 lg:px-9">
          <span className="lg:hidden"><Logo /></span>
          <div className="hidden w-105 max-w-full lg:block">{search && <SearchBar key={search.path} {...search} />}</div>
          <div className="flex items-center gap-2.5">
            <Button asChild variant="outline" size="icon" className="relative">
              <Link href="/notifications" aria-label={unread ? `${unread} unread notifications` : "Notifications"}><Bell />
                {unread > 0 && <span aria-hidden="true" className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-xs leading-none font-bold text-white">{unread > 99 ? "99+" : unread}</span>}</Link>
            </Button>
            <span className="max-lg:hidden"><AccountMenu dashboard={homeFor(role)} dashboardLabel="Overview" /></span>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild><button type="button" aria-label="Open the whole menu" className="cursor-pointer rounded-full lg:hidden"><Avatar name={user?.name} src={user?.image || undefined} className="size-11" /></button></DialogTrigger>
              <DialogPortal>
                <DialogOverlay className="lg:hidden" />
                <MenuPanel id="jh-workspace-nav" aria-describedby={undefined} className={cn("fixed inset-y-0 right-0 z-[75] w-72 max-w-[86vw] overflow-y-auto px-3.5 py-4 shadow-2xl duration-300 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:animate-in data-[state=open]:slide-in-from-right lg:hidden", dark ? "bg-ink" : "bg-white")}>
                  <div className="mb-4 flex items-center justify-between pl-2.5">
                    <DialogTitle className={cn("text-lg", dark && "text-white")}>{title}</DialogTitle>
                    <DialogClose asChild><Button variant="outline" size="icon" aria-label="Close the menu"><X /></Button></DialogClose>
                  </div>
                  {menu}
                  <PanelAccount dark={dark} />
                </MenuPanel>
              </DialogPortal>
            </Dialog>
          </div>
        </header>
        <main className="mx-auto w-full max-w-(--jh-page) flex-1 px-4 pt-6 pb-14 lg:px-9 lg:pt-9" id="main-content" tabIndex={-1}>{children}</main>
        <nav aria-label="Main pages" className="sticky bottom-0 z-30 border-t border-line bg-white px-1 pt-1.5 pb-[max(.625rem,env(safe-area-inset-bottom))] lg:hidden">
          <ul className="grid grid-cols-5">{tabs.map(({ href, label: name, icon: Icon }) => (
            <li key={href}><Link href={href} aria-current={active === href ? "page" : undefined} className="flex min-h-12 flex-col items-center justify-center gap-0.75 text-xs font-bold text-ink-soft aria-[current=page]:text-brand-700"><Icon aria-hidden="true" strokeWidth={1.8} className="size-5.25" />{name}</Link></li>))}</ul>
        </nav>
      </div>
    </div>
  );
}

/** Searches the list that this kind of account uses most, and opens it. */
function SearchBar({ path, param, label }: { path: string; param: string; label: string }) {
  const router = useRouter();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("text") || "").trim();
    router.push(text ? `${path}?${new URLSearchParams({ [param]: text })}` : path);
  };
  return <form role="search" onSubmit={submit} className="relative"><Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-ink-soft" />
    <Input name="text" type="search" enterKeyHint="search" maxLength={120} aria-label={label} placeholder={label} className="pl-10.5" /></form>;
}

function PanelAccount({ dark }: { dark: boolean }) {
  const { user, logout } = useAuth();
  return <div className={cn("mt-6 border-t pt-4 pl-2.5", dark ? "border-gray-700" : "border-line")}><p className={cn("mb-3 truncate text-note", dark ? "text-gray-400" : "text-ink-soft")}>{user?.email}</p><Button variant="outline" className="w-full" onClick={logout}>Sign out</Button></div>;
}
