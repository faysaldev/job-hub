"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { NavGroup } from "@/src/lib/navigation";
import { activeHref } from "@/src/lib/siteLinks";

/** The grouped links beside a workspace. The same list is used on desktop and in the phone panel. `counts` has a number per address. */
export default function SideMenu({ groups, counts = {}, dark = false, onNavigate }: { groups: NavGroup[]; counts?: Record<string, number | undefined>; dark?: boolean; onNavigate?: () => void }) {
  const active = activeHref(usePathname(), groups.flatMap((group) => group.links.map((link) => link.href)));
  return (
    <nav aria-label="Workspace sections" className="flex flex-col gap-4">
      {groups.map((group) => (
        <div key={group.title}>
          <p className={cn("px-2.5 pb-1.5 text-note font-bold", dark ? "text-gray-400" : "text-ink-soft")}>{group.title}</p>
          <ul className="space-y-0.5">
            {group.links.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link href={href} onClick={onNavigate} aria-current={active === href ? "page" : undefined}
                  className={cn("flex min-h-10 items-center gap-2.75 rounded-lg px-2.5 text-nav font-medium transition-colors aria-[current=page]:font-bold",
                    dark ? "text-gray-300 hover:bg-white/10 hover:text-white aria-[current=page]:bg-brand aria-[current=page]:text-white"
                      : "text-gray-700 hover:bg-gray-100 hover:text-ink aria-[current=page]:bg-brand-100 aria-[current=page]:text-brand-700")}>
                  <Icon aria-hidden="true" strokeWidth={1.8} className="size-4.5 shrink-0" /><span className="flex-1">{label}</span>
                  {!!counts[href] && <span className={cn("min-w-5.5 rounded-full px-1.5 py-0.5 text-center text-xs font-bold text-white", dark ? "bg-gray-700" : "bg-ink")}>{counts[href]}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
