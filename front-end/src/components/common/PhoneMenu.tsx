"use client";
import type { RefObject } from "react";
import Link from "next/link";
import { Bell, LayoutDashboard, LogOut, Plus, X } from "lucide-react";
import { Content as MenuPanel } from "@radix-ui/react-dialog";
import Logo from "@/src/components/common/Logo";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogClose, DialogOverlay, DialogPortal, DialogTitle } from "@/src/components/ui/dialog";
import { useAuth } from "@/src/hooks/useAuth";
import { signUpPath } from "@/src/lib/signIn";
import { SITE_LINKS } from "@/src/lib/siteLinks";

/** The full-screen menu of the site header on phones and tablets. */
export default function PhoneMenu({ open, onOpenChange, opener, active, unread, dashboard, dashboardLabel }: {
  open: boolean; onOpenChange: (open: boolean) => void; opener: RefObject<HTMLButtonElement | null>; active?: string; unread: number; dashboard: string; dashboardLabel: string }) {
  const { user, isAuthenticated, logout } = useAuth(), recruiter = user?.role === "recruiter";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay className="lg:hidden" />
        <MenuPanel id="jh-mobile-navigation" aria-describedby={undefined} onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus(); }} className="fixed inset-0 z-[75] flex flex-col overflow-y-auto bg-white data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 lg:hidden">
          <DialogTitle className="sr-only">Menu</DialogTitle>
          <div className="jh-container flex h-(--jh-header) shrink-0 items-center justify-between border-b border-line">
            <Logo />
            <DialogClose asChild><Button variant="ghost" size="icon" className="-mr-2" aria-label="Close navigation"><X className="size-6" /></Button></DialogClose>
          </div>
          <nav aria-label="Mobile navigation" className="jh-container flex flex-1 flex-col py-4">
            {SITE_LINKS.map(({ href, label }, index) => (
              <Link key={href} href={href} onClick={() => onOpenChange(false)} aria-current={active === href ? "page" : undefined} style={{ animationDelay: `${index * 50}ms` }}
                className="jh-rise border-b border-line py-4 text-xl font-semibold tracking-tight text-ink aria-[current=page]:text-brand">{label}</Link>
            ))}
            <div className="jh-rise mt-auto grid gap-3 pt-8 pb-4" style={{ animationDelay: "300ms" }}>
              {isAuthenticated ? (
                <>
                  <p className="truncate text-sm text-ink-soft">{user?.email}</p>
                  {recruiter && <Button asChild size="lg"><Link href="/recruiter/create-job"><Plus /> Post a job</Link></Button>}
                  <Button asChild size="lg" variant={recruiter ? "outline" : "default"}><Link href={dashboard}><LayoutDashboard /> {dashboardLabel}</Link></Button>
                  <Button asChild size="lg" variant="outline"><Link href="/notifications"><Bell /> Notifications{unread > 0 ? ` (${unread})` : ""}</Link></Button>
                  <Button size="lg" variant="ghost" className="text-destructive" onClick={logout}><LogOut /> Sign out</Button>
                </>
              ) : (
                <>
                  <Button asChild size="lg"><Link href={signUpPath("recruiter", "/recruiter/create-job")}>Post a Job</Link></Button>
                  <Button asChild size="lg" variant="outline"><Link href="/sign-in">Sign In</Link></Button>
                </>
              )}
            </div>
          </nav>
        </MenuPanel>
      </DialogPortal>
    </Dialog>
  );
}
