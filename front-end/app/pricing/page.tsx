import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Check } from "lucide-react";
import PublicPage, { Mark, PageHero, SectionHeading } from "@/src/components/public/PublicPage";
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
    <PublicPage>
      <PageHero title={<>Start free, <Mark>pay</Mark> when you hire more</>}>Plans are for employers. Looking for work costs nothing.</PageHero>
      {!data && <RetryNotice>The plans could not be loaded.</RetryNotice>}
      <section aria-label="Plans" className="bg-canvas pt-6 pb-20 sm:pb-28"><div className="jh-container">
        <ul className="flex flex-wrap justify-center gap-5">
          {regular.map((plan) => <li key={plan.key} className="flex w-full max-w-sm flex-col rounded-3xl border border-line bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:w-[calc(50%-0.625rem)] xl:w-[calc(25%-0.9375rem)]">
            <h2 className="text-lg font-semibold text-ink">{plan.name}</h2><p className="mt-1 text-sm leading-6 text-ink-soft xl:min-h-12">{plan.description}</p>
            <p className="mt-5 text-4xl font-semibold tracking-tight text-ink">{planPrice(plan)}{!!plan.priceCents && <span className="ml-1 text-sm font-normal tracking-normal text-ink-soft">a month</span>}</p>
            <ul className="mt-6 mb-8 space-y-3 text-sm text-ink-soft">{planPoints(plan).map((point) => <li key={point} className="flex items-start gap-2.5"><Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />{point}</li>)}</ul>
            <Link href={plan.priceCents ? "/recruiter/billing" : "/recruiter/create-job"} aria-label={`${plan.priceCents ? "Choose" : "Start with"} ${plan.name}`} className={buttonVariants({ variant: plan.priceCents ? "outline" : "default", className: "mt-auto w-full" })}>{plan.priceCents ? `Choose ${plan.name}` : "Start free"}</Link></li>)}
        </ul>
        {custom && <div className="mt-5 flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-line bg-white p-7 shadow-sm"><div><h2 className="text-lg font-semibold text-ink">{custom.name}</h2><p className="mt-1 text-ink-soft">{custom.description}</p></div><Link href="/contact" className={buttonVariants({ variant: "outline" })}>Talk to us</Link></div>}
        {plans.length > 0 && <p className="mt-8 text-center text-sm text-ink-soft">Prices are in US dollars. You can cancel any time and keep your plan until the end of the month you paid for.</p>}
      </div></section>
      <section aria-labelledby="price-questions" className="bg-white py-20 sm:py-28"><div className="jh-container max-w-3xl!"><SectionHeading id="price-questions" title="Before you choose" /><FaqList questions={FAQ[1].questions} /></div></section>
    </PublicPage>
  );
}
