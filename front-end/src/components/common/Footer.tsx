"use client";

import Link from "next/link";
import Logo from "@/src/components/common/Logo";
import { useAuth } from "@/src/hooks/useAuth";
import { homeFor } from "@/src/lib/roles";
import { FOOTER_LINKS, LEGAL_LINKS } from "@/src/lib/siteLinks";

const link = "text-sm text-ink-soft transition-colors hover:text-brand";

export default function Footer() {
  const { user, isAuthenticated } = useAuth();
  const account = isAuthenticated
    ? { label: user?.role === "admin" ? "Admin portal" : "Dashboard", href: homeFor(user?.role) }
    : { label: "Sign In", href: "/sign-in" };
  const sections = FOOTER_LINKS.map((section) => section.title === "JobHub" ? { ...section, links: [account, ...section.links] } : section);
  return (
    <footer className="border-t border-line bg-white">
      <div className="jh-container grid gap-10 py-14 sm:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="sm:col-span-3 lg:col-span-1">
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-6 text-ink-soft">Find jobs, compare salaries and read company reviews. Employers can post jobs and manage hiring in one place.</p>
        </div>
        {sections.map((section) => (
          <nav key={section.title} aria-label={section.title}>
            <h2 className="mb-4 text-sm font-semibold text-ink">{section.title}</h2>
            <ul className="space-y-3">{section.links.map((item) => <li key={item.href}><Link className={link} href={item.href}>{item.label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
      <div className="jh-container"><div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line py-6 text-sm text-ink-soft"><p>© {new Date().getFullYear()} JobHub. All rights reserved.</p>
        <nav aria-label="Legal"><ul className="flex flex-wrap gap-x-6 gap-y-2">{LEGAL_LINKS.map((item) => <li key={item.href}><Link className={link} href={item.href}>{item.label}</Link></li>)}</ul></nav></div></div>
    </footer>
  );
}
