import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** The top of a job, company or candidate page: picture, name, facts and the main actions. */
export default function DetailHeader({ back, picture, title, subtitle, badges, facts, actions, cover, children }: { cover?: ReactNode; back: { href: string; label: string }; picture: ReactNode; title: string; subtitle?: ReactNode; badges?: ReactNode; facts?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <section className="border-b border-line bg-white pt-6 pb-10"><div className="jh-container jh-rise">
      <Link href={back.href} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-ink-soft hover:text-brand"><ArrowLeft aria-hidden="true" className="size-4" />{back.label}</Link>
      {cover && <div className="h-32 overflow-hidden rounded-3xl sm:h-48">{cover}</div>}
      <div className={`flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between ${cover ? "px-1 sm:px-8" : ""}`}>
        <div className="flex min-w-0 flex-col gap-5 sm:flex-row">{cover ? <div className="relative -mt-12 w-fit shrink-0 self-start rounded-3xl bg-white p-1.5 shadow-lg">{picture}</div> : picture}<div className={`min-w-0 ${cover ? "sm:pt-5" : ""}`}><h1 className="text-3xl font-semibold tracking-tight wrap-break-word text-ink sm:text-4xl">{title}</h1>{subtitle && <div className="mt-1.5 text-lg text-ink-soft">{subtitle}</div>}
          {facts && <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">{facts}</ul>}{badges && <div className="mt-4 flex flex-wrap gap-2">{badges}</div>}</div></div>
        {actions && <div className={`flex shrink-0 flex-wrap gap-2.5 ${cover ? "lg:pt-6" : ""}`}>{actions}</div>}
      </div>{children}
    </div></section>
  );
}
export const Fact = ({ icon: Icon, children }: { icon: React.ElementType; children: ReactNode }) => <li className="flex items-center gap-1.5"><Icon aria-hidden="true" className="size-4 shrink-0 text-gray-400" />{children}</li>;
export const DetailCard = ({ title, children, className = "" }: { title?: ReactNode; children: ReactNode; className?: string }) => <section className={`rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-7 ${className}`}>{title && <h2 className="mb-4 text-lg font-semibold text-ink">{title}</h2>}{children}</section>;
