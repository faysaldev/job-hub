import type { ReactNode } from "react";
import Header from "@/src/components/common/Header";
import Footer from "@/src/components/common/Footer";
import { cn } from "@/lib/utils";

export default function PublicPage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex min-h-screen flex-col bg-white", className)}><Header /><main id="main-content" className="flex-1">{children}</main><Footer /></div>;
}

/** The word in a heading that stands out. */
export const Mark = ({ children }: { children: ReactNode }) => <span className="jh-mark">{children}</span>;

/** The opening of a public page: a centred heading on white, ending in the pale curve. */
export function PageHero({ title, children, actions }: { title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-white pt-16 pb-24 text-center sm:pt-20 sm:pb-28">
      <div aria-hidden="true" className="absolute -bottom-px left-1/2 h-16 w-[140%] -translate-x-1/2 rounded-t-[50%] bg-canvas sm:h-20" />
      <div className="jh-container relative">
        <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight text-ink sm:text-5xl sm:leading-[1.15]">{title}</h1>
        {children && <div className="mx-auto mt-5 max-w-xl text-base leading-7 text-ink-soft">{children}</div>}
        {actions && <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>}
      </div>
    </section>
  );
}

export function SectionHeading({ id, title, children, className }: { id: string; title: string; children?: ReactNode; className?: string }) {
  return <div className={cn("mx-auto mb-12 max-w-2xl text-center", className)}><h2 id={id} className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h2>
    {children && <p className="mt-4 text-base leading-7 text-ink-soft">{children}</p>}</div>;
}
