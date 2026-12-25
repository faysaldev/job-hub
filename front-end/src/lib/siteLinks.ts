/** Links in the site header and footer. */
export const SITE_LINKS = [
  { href: "/job", label: "Find jobs" },
  { href: "/companies", label: "Companies" },
  { href: "/salaries", label: "Salaries" },
  { href: "/events", label: "Events" },
  { href: "/candidates", label: "Candidates" },
  { href: "/employers", label: "For employers" },
];
export const FOOTER_LINKS = [
  { title: "Find work", links: [{ label: "Find jobs", href: "/job" }, { label: "Companies", href: "/companies" }, { label: "Salaries", href: "/salaries" }, { label: "Hiring events", href: "/events" }] },
  { title: "Hire people", links: [{ label: "For employers", href: "/employers" }, { label: "Pricing", href: "/pricing" }, { label: "Candidates", href: "/candidates" }] },
  { title: "JobHub", links: [{ label: "How it works", href: "/how-it-works" }, { label: "About us", href: "/about" }, { label: "Questions", href: "/faq" }, { label: "Contact", href: "/contact" }] },
];
export const LEGAL_LINKS = [{ label: "Privacy", href: "/privacy-policy" }, { label: "Terms", href: "/terms-of-service" }, { label: "Cookies", href: "/cookie-policy" }];

/** The most exact match only, so that "Saved jobs" does not also light up "Browse jobs". */
export const activeHref = (pathname: string, hrefs: string[]) => {
  const here = pathname === "/recruiter/create-job" ? "/recruiter/jobs" : pathname;
  return hrefs.filter((href) => here === href || (!["/recruiter", "/job-seeker", "/admin"].includes(href) && here.startsWith(`${href}/`)))
    .sort((a, b) => b.length - a.length)[0];
};
