"use client";

import Link from "next/link";
import { useAuth } from "@/src/hooks/useAuth";
import { homeFor } from "@/src/lib/roles";

const footerSections = [
  {
    title: "Explore",
    links: [
      { label: "Find Jobs", href: "/job" },
      { label: "Companies", href: "/companies" },
      { label: "Salaries", href: "/salaries" },
      { label: "Hiring Events", href: "/events" },
      { label: "Find Candidates", href: "/candidates" },
    ],
  },
  {
    title: "Platform",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Sign In", href: "/auth" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Terms of Service", href: "/terms-of-service" },
    ],
  },
];

export default function Footer() {
  const { user, isAuthenticated } = useAuth();
  return (
    <footer className="jh-footer border-t border-[#e5e7eb] bg-white text-[#111827]">
      <div className="jh-container grid gap-10 py-14 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Link href="/" className="inline-flex items-center gap-2 group select-none" aria-label="JOB ! HUB home">
            <div className="flex flex-col leading-none font-black text-[#111827]">
              <span className="text-[12px] font-black tracking-widest text-[#111827]">JOB !</span>
              <span className="text-sm font-black tracking-tight text-neutral-500">HUB</span>
            </div>
          </Link>
          <p className="max-w-sm text-xs leading-6 text-[#596d7e]">
            Find jobs, compare salaries and read company reviews. Employers can post jobs and manage hiring in one place.
          </p>
        </div>
        {footerSections.map((section) => (
          <div key={section.title}>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-wider text-[#111827]">{section.title}</h2>
            <ul className="space-y-2.5">
              {section.links.map((link) => link.href === "/auth" && isAuthenticated ? { label: user?.role === "admin" ? "Admin portal" : "Dashboard", href: homeFor(user?.role) } : link).map((link) => (
                <li key={link.href}>
                  <Link className="text-xs text-[#596d7e] hover:text-black transition-colors" href={link.href}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[#e5e7eb]">
        <div className="jh-container flex flex-wrap justify-between gap-3 py-6 text-xs text-[#596d7e]">
          <span>© {new Date().getFullYear()} JOB ! HUB. All rights reserved.</span>
          <span>Jobs and hiring in one place</span>
        </div>
      </div>
    </footer>
  );
}
