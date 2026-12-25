import type { ReactNode } from "react";

/** The top of a job or company page: a wide band, the logo over its edge, name, facts and the main actions. */
export default function DetailHeader({ cover, picture, title, badge, subtitle, facts, actions, children }: { cover: ReactNode; picture: ReactNode; title: string; badge?: ReactNode; subtitle?: ReactNode; facts?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <section className="border-b border-line bg-white pt-5 pb-7"><div className="jh-container">
      <div className="h-42.5 overflow-hidden rounded-3xl">{cover}</div>
      <div className="relative -mt-10 flex flex-col items-start gap-x-5.5 gap-y-4 px-1 sm:flex-row sm:flex-wrap sm:px-7">
        <div className="rounded-[calc(27px*var(--jh-corner))] border-5 border-white bg-white">{picture}</div>
        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-2 max-sm:basis-auto sm:pt-14.5"><div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h1 className="min-w-0 text-page font-bold tracking-[-.025em] wrap-break-word text-ink sm:text-4xl sm:leading-[1.15]">{title}</h1>{badge}</div>{subtitle}{facts}</div>
        {actions && <div className="flex flex-wrap gap-2.5 sm:pt-15.5">{actions}</div>}
      </div>{children}
    </div></section>
  );
}
export const Fact = ({ icon: Icon, children }: { icon: React.ElementType; children: ReactNode }) => <li className="flex items-center gap-1.5"><Icon aria-hidden="true" className="size-4 shrink-0 text-gray-400" />{children}</li>;
export const DetailCard = ({ title, children, className = "" }: { title?: ReactNode; children: ReactNode; className?: string }) => <section className={`rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-7 ${className}`}>{title && <h2 className="mb-4 text-lg font-semibold text-ink">{title}</h2>}{children}</section>;
