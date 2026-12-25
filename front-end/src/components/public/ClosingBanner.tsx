import Link from "next/link";
import { CalendarCheck, CircleCheck } from "lucide-react";
import Parallax from "@/src/components/motion/Parallax";
import Reveal from "@/src/components/motion/Reveal";
import { buttonVariants } from "@/src/components/ui/button";

const card = "flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-sm font-semibold text-ink shadow-2xl";

/** The same last step on every public page. */
export default function ClosingBanner({ employers = false }: { employers?: boolean }) {
  return (
    <section className="bg-white py-16 sm:py-20" aria-labelledby="closing-heading">
      <div className="jh-container"><Reveal><div className="relative overflow-hidden rounded-3xl bg-brand px-6 py-14 text-white sm:px-12 sm:py-20">
        <div className="relative z-10 max-w-lg"><h2 id="closing-heading" className="text-3xl font-semibold tracking-tight sm:text-5xl sm:leading-[1.12]">{employers ? "Post your first job for free" : "Your next job could be open today"}</h2>
          <p className="mt-4 leading-7 text-white/90">{employers ? "Create an account, describe the job and publish it when you are ready." : "Look around without an account. Create one when you want to apply."}</p>
          <div className="mt-8 flex flex-wrap gap-3">{(employers ? [["Post a job", "/recruiter/create-job"], ["See prices", "/pricing"]] : [["Find jobs", "/job"], ["Create an account", "/sign-up"]]).map(([label, href], index) =>
            <Link key={href} href={href} className={buttonVariants({ size: "lg", variant: index ? "ghost" : "default", className: index ? "border border-white/50 text-white hover:bg-white/10" : "" })}>{label}</Link>)}</div></div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-10 hidden w-80 lg:block">
          <Parallax speed={0.12} className="absolute right-0 top-16"><div className={`${card} rotate-3`}><CalendarCheck className="size-5 text-brand" />Interview planned</div></Parallax>
          <Parallax speed={-0.1} className="absolute left-0 top-1/2"><div className={`${card} -rotate-3`}><CircleCheck className="size-5 text-emerald-600" />{employers ? "Offer accepted" : "Application sent"}</div></Parallax></div>
      </div></Reveal></div>
    </section>
  );
}
