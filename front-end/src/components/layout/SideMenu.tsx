"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavGroup } from "@/src/lib/navigation";
import { activeHref } from "@/src/lib/siteLinks";

/** The grouped links beside a workspace. The same list is used on desktop and in the phone panel. */
export default function SideMenu({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  const active = activeHref(usePathname(), groups.flatMap((group) => group.links.map((link) => link.href)));
  return (
    <nav aria-label="Workspace sections" className="space-y-6">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="mb-1.5 px-3 text-xs font-medium text-ink-soft">{group.title}</p>
          <ul className="space-y-0.5">
            {group.links.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link href={href} onClick={onNavigate} aria-current={active === href ? "page" : undefined}
                  className="flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-gray-100 hover:text-ink aria-[current=page]:bg-brand-50 aria-[current=page]:font-semibold aria-[current=page]:text-brand-700">
                  <Icon aria-hidden="true" className="size-4.5 shrink-0" />{label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
