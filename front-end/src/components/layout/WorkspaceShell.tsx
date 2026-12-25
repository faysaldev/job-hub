"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Content as MenuPanel } from "@radix-ui/react-dialog";
import Header from "@/src/components/common/Header";
import SideMenu from "@/src/components/layout/SideMenu";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogClose, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger } from "@/src/components/ui/dialog";
import { useAuth } from "@/src/hooks/useAuth";
import { WORKSPACES } from "@/src/lib/navigation";
import { homeFor } from "@/src/lib/roles";
import { WorkspaceLoading } from "@/src/components/feedback/LoadingStates";

export default function WorkspaceShell({ role, children }: { role: "recruiter" | "seeker"; children: ReactNode }) {
  const { user, isAuthenticated, sessionChecked } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => { setMobileOpen(false); }, [pathname]);
  useEffect(() => {
    if (!sessionChecked) return;
    if (user && user.role !== role) router.replace(homeFor(user.role));
    else if (!isAuthenticated) router.replace("/auth");
  }, [isAuthenticated, sessionChecked, role, router, user]);

  if (!sessionChecked || !isAuthenticated || !user || user.role !== role) return <WorkspaceLoading />;
  const { title, label, groups } = WORKSPACES[role];
  return (
    <div className="jobhub-workspace min-h-screen bg-canvas">
      <Header wide />
      <div className="flex min-h-[calc(100vh-var(--jh-header))]">
        <aside aria-label={`${label} workspace navigation`} className="sticky top-(--jh-header) hidden h-[calc(100vh-var(--jh-header)-1px)] w-64 shrink-0 overflow-y-auto border-r border-line bg-white px-3 py-6 lg:block">
          <p className="mb-5 px-3 text-lg font-semibold tracking-tight text-ink">{title}</p>
          <SideMenu groups={groups} />
        </aside>
        <main className="min-w-0 flex-1" id="main-content" tabIndex={-1}>
          <div className="border-b border-line bg-white px-4 py-2.5 lg:hidden">
            <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
              <DialogTrigger asChild><Button variant="outline" size="sm"><Menu /> Workspace menu</Button></DialogTrigger>
              <DialogPortal>
                <DialogOverlay className="lg:hidden" />
                <MenuPanel id="jh-workspace-nav" aria-describedby={undefined} className="fixed inset-y-0 left-0 z-[75] w-72 max-w-[86vw] overflow-y-auto bg-white px-3 py-4 shadow-2xl duration-300 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:animate-in data-[state=open]:slide-in-from-left lg:hidden">
                  <div className="mb-4 flex items-center justify-between pl-3">
                    <DialogTitle>{title}</DialogTitle>
                    <DialogClose asChild><Button variant="ghost" size="icon" aria-label="Close workspace navigation"><X /></Button></DialogClose>
                  </div>
                  <SideMenu groups={groups} onNavigate={() => setMobileOpen(false)} />
                </MenuPanel>
              </DialogPortal>
            </Dialog>
          </div>
          <div className="mx-auto w-full max-w-[1400px] px-4 pt-6 pb-16 sm:px-6 lg:px-10 lg:pt-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
