/** Links in the site header and footer. */
export const SITE_LINKS = [
  { href: "/job", label: "Find Jobs" },
  { href: "/companies", label: "Companies" },
  { href: "/salaries", label: "Salaries" },
  { href: "/events", label: "Events" },
  { href: "/candidates", label: "Find Candidates" },
  { href: "/employers", label: "For Employers" },
];
export const FOOTER_LINKS = [
  { title: "Find work", links: [{ label: "Find Jobs", href: "/job" }, { label: "Companies", href: "/companies" }, { label: "Salaries", href: "/salaries" }, { label: "Hiring Events", href: "/events" }] },
  { title: "Hire people", links: [{ label: "For Employers", href: "/employers" }, { label: "Pricing", href: "/pricing" }, { label: "Find Candidates", href: "/candidates" }] },
  { title: "JobHub", links: [{ label: "How It Works", href: "/how-it-works" }, { label: "About Us", href: "/about" }, { label: "Questions", href: "/faq" }, { label: "Contact", href: "/contact" }] },
];
export const LEGAL_LINKS = [{ label: "Privacy Policy", href: "/privacy-policy" }, { label: "Terms of Service", href: "/terms-of-service" }, { label: "Cookie Policy", href: "/cookie-policy" }];

/** The most exact match only, so that "Saved jobs" does not also light up "Browse jobs". */
export const activeHref = (pathname: string, hrefs: string[]) =>
  hrefs.filter((href) => pathname === href || (!["/recruiter", "/job-seeker", "/admin"].includes(href) && pathname.startsWith(`${href}/`)))
    .sort((a, b) => b.length - a.length)[0];
