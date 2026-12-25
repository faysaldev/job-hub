import Link from "next/link";
import Logo from "@/src/components/common/Logo";
import { FOOTER_LINKS, LEGAL_LINKS } from "@/src/lib/siteLinks";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="jh-container flex flex-col gap-10 pt-14 pb-8">
        <div className="flex flex-wrap gap-x-16 gap-y-8">
          <div className="flex flex-[2_1_280px] flex-col items-start gap-3.5">
            <Logo />
            <p className="max-w-80 text-sm leading-relaxed text-ink-soft">Find jobs, compare salaries and read company reviews. Employers can post jobs and manage hiring in one place.</p>
          </div>
          {FOOTER_LINKS.map(({ title, links }) => (
            <nav key={title} aria-label={title} className="flex-[1_1_130px]">
              <h2 className="mb-1 text-sm font-bold text-ink">{title}</h2>
              <ul>{links.map(({ href, label }) => <li key={href}><Link href={href} className="block py-1.5 text-sm leading-6 text-ink-soft transition-colors hover:text-brand-700">{label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-6 text-note text-ink-soft">
          <p>© {new Date().getFullYear()} JobHub</p>
          <nav aria-label="Legal"><ul className="flex flex-wrap gap-x-5">{LEGAL_LINKS.map(({ href, label }) => <li key={href}><Link href={href} className="inline-block py-1 font-bold transition-colors hover:text-brand-700">{label}</Link></li>)}</ul></nav>
        </div>
      </div>
    </footer>
  );
}
