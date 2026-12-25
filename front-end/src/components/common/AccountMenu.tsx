"use client";

import Link from "next/link";
import { Bell, LayoutDashboard, LogOut } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/src/components/ui/dropdown-menu";
import { useAuth } from "@/src/hooks/useAuth";
import { roleLabel } from "@/src/lib/roles";

export const initials = (name = "") => name.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join("") || "U";

export default function AccountMenu({ dashboard, dashboardLabel }: { dashboard: string; dashboardLabel: string }) {
  const { user, logout } = useAuth();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex cursor-pointer items-center gap-2.5 rounded-full text-left" aria-label={`Account menu, ${user?.name || "my account"}`}>
        <span className="grid size-10 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{initials(user?.name)}</span>
        <span className="hidden max-w-32 truncate text-sm font-bold text-ink xl:block">{user?.name || "My account"}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-60">
        <DropdownMenuLabel><span className="block text-ink">{roleLabel(user?.role)}</span><span className="block truncate text-xs font-normal text-ink-soft">{user?.email}</span></DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href={dashboard}><LayoutDashboard /> {dashboardLabel}</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/notifications"><Bell /> Notifications</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={logout}><LogOut /> Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
