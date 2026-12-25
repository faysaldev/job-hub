import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Band, Intro, Panel, Ticks } from "@/src/components/public/blocks";
import PublicPage from "@/src/components/public/PublicPage";
import FaqList from "@/src/components/public/FaqList";
import RetryNotice from "@/src/components/public/RetryNotice";
import { buttonVariants } from "@/src/components/ui/button";
import { FAQ } from "@/src/lib/faq";
import { planPoints, planPrice, sortedPlans } from "@/src/lib/plans";
import { publicData } from "@/src/lib/publicMetadata";
import type { BillingPlan } from "@/src/redux/features/billing/billingApi";

export const metadata: Metadata = { title: "Pricing for employers", description: "Compare JobHub plans for employers. Start with one open job for free. Looking for work costs nothing.", alternates: { canonical: "/pricing" } };
export default async function Page() {
  await connection();
  const data = await publicData<{ plans: BillingPlan[] }>("billing/plans");
  const plans = sortedPlans(data?.plans ?? []), custom = plans.find((plan) => plan.priceCents === null), regular = plans.filter((plan) => plan.priceCents !== null);
  return (
    <PublicPage className="bg-canvas">
      <Intro title="Start free, pay when you hire more" text="Plans are for employers. Looking for work costs nothing." />
      {!data && <RetryNotice>The plans could not be loaded.</RetryNotice>}
      <section aria-label="Plans" className="pt-4 pb-18"><div className="jh-container flex flex-col gap-6">
        {regular.length > 0 && <div className="overflow-hidden rounded-[calc(20px*var(--jh-corner))] border border-line bg-line shadow-sm"><ul className="-mr-px -mb-px grid gap-px sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
          {regular.map((plan, index) => { const main = index === 2; return <li key={plan.key} className={`flex flex-col gap-4.5 px-6 py-7 ${main ? "bg-brand-50" : "bg-white"}`}>
            <h2 className="text-xl leading-snug font-bold text-ink">{plan.name}</h2><p className="text-note text-ink-soft">{plan.description}</p>
            <p className="text-headline leading-none font-bold tracking-[-.03em] text-ink">{planPrice(plan)}<span className="text-sm font-medium tracking-normal text-ink-soft"> a month</span></p>
            <Link href={plan.priceCents ? "/recruiter/billing" : "/recruiter/create-job"} className={buttonVariants({ variant: main ? "brand" : "outline", className: "w-full" })}>{plan.priceCents ? `Choose ${plan.name}` : "Start free"}</Link>
            <Ticks items={planPoints(plan)} /></li>; })}</ul></div>}
        {custom && <Panel as="div"><div className="flex flex-wrap items-center justify-between gap-4"><div className="min-w-0 space-y-0.5"><h2 className="text-xl leading-snug font-bold text-ink">{custom.name}</h2><p className="text-field text-ink-soft">{custom.description}</p></div><Link href="/contact" className={buttonVariants({ variant: "outline" })}>Talk to us</Link></div></Panel>}
        {plans.length > 0 && <p className="text-note text-ink-soft">Prices are in US dollars. You can cancel at any time and keep the plan until the end of the month you paid for.</p>}
      </div></section>
      <Band white labelledBy="price-questions"><div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_2fr]"><h2 id="price-questions" className="text-section font-bold tracking-[-.015em] text-ink">Before you choose</h2><FaqList questions={FAQ[1].questions} /></div></Band>
    </PublicPage>
  );
}
