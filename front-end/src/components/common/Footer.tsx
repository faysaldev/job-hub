"use client";

import Link from "next/link";
import Logo from "@/src/components/common/Logo";
import { useAuth } from "@/src/hooks/useAuth";
import { homeFor } from "@/src/lib/roles";

const link = "text-sm text-ink-soft transition-colors hover:text-brand";

export default function Footer() {
  const { user, isAuthenticated } = useAuth();
  const account = isAuthenticated
    ? { label: user?.role === "admin" ? "Admin portal" : "Dashboard", href: homeFor(user?.role) }
    : { label: "Sign In", href: "/auth" };
  const sections = [
    { title: "Find work", links: [{ label: "Find Jobs", href: "/job" }, { label: "Companies", href: "/companies" }, { label: "Salaries", href: "/salaries" }, { label: "Hiring Events", href: "/events" }] },
    { title: "Hire people", links: [{ label: "Find Candidates", href: "/candidates" }, account] },
    { title: "JobHub", links: [{ label: "About Us", href: "/about" }, { label: "Contact", href: "/contact" }, { label: "Privacy Policy", href: "/privacy-policy" }, { label: "Terms of Service", href: "/terms-of-service" }] },
  ];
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
      <div className="jh-container border-t border-line py-6 text-sm text-ink-soft">© {new Date().getFullYear()} JobHub. All rights reserved.</div>
    </footer>
  );
}
