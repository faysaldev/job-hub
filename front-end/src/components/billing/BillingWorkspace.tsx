"use client";
import { Notice } from "@/src/components/ui/notice";
import { Button } from "@/src/components/ui/button";
import { ui, PageHeader } from "@/src/components/layout/workspaceUi";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Check, CreditCard, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { usePublicPlansQuery, useBillingDashboardQuery, useBillingActionMutation } from "@/src/redux/features/billing/billingApi";
import { confirmAction } from "@/src/lib/confirm";
const primary = ui.primary;
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents/100);
const limitText = (value: number) => value >= 100000 ? "Unlimited" : value.toLocaleString("en-US");
export default function BillingWorkspace() {
  const search = useSearchParams();
  const [busy, setBusy] = useState("");
  const { data: plansData, isLoading: plansLoading, isError: plansError, refetch: refetchPlans } = usePublicPlansQuery();
  const { data, isLoading, isError, refetch } = useBillingDashboardQuery();
  const [act] = useBillingActionMutation();
  const profile = data?.data;
  const owner = profile?.teamRole === "owner";
  const currentPrice = profile?.plan.priceCents || 0;
  const scheduled = profile?.subscription.scheduledPlan;
  const ending = !!profile?.subscription.paid && (!!scheduled || !!profile.subscription.cancelAtPeriodEnd);
  const switchLater = async (plan: { key: string; name: string }) => {
    if (await confirmAction({ title: `Switch to ${plan.name} at your next renewal?`, description: "You keep your current plan until then.", confirmLabel: "Switch plan" }))
      void execute({ action: "downgrade", planKey: plan.key });
  };
  const execute = async (action: { action: "checkout" | "upgrade" | "downgrade"; planKey: string } | { action: "portal" }) => {
    setBusy(action.action !== "portal" ? action.planKey : "portal");
    try {
      const result = await act(action).unwrap();
      const destination = result.data.checkoutUrl || result.data.portalUrl;
      if (!destination && result.data.status === "verifying") {
        toast.success("Upgrade requested. New seats and quotas appear after Stripe verifies the invoice.");
        await refetch(); setBusy(""); return;
      }
      if (action.action === "downgrade") {
        toast.success(result.data.message || "Plan change saved");
        await refetch(); setBusy(""); return;
      }
      if (!destination) throw new Error("No secure redirect was returned");
      // Redirect to Stripe-hosted checkout/portal. Returning does not grant access.
      window.location.assign(destination);
    } catch (error: any) { toast.error(error?.data?.message || error?.message || "Unable to start billing"); setBusy(""); }
  };
  return <RecruiterLayout><div className="space-y-7 pb-12">
    <PageHeader kicker="Your company" title="Plans and billing" action={<Button variant="outline" onClick={() => { refetch(); refetchPlans(); }} type="button"><RefreshCw />Refresh</Button>}>Your plan, what you use of it and your invoices.</PageHeader>
    {(search.get("checkout") === "returned" || search.get("promotion") === "returned") &&
      <Notice tone="warning">We are waiting for Stripe to confirm your payment. Refresh this page in a moment.</Notice>}
    {(search.get("checkout") === "canceled" || search.get("promotion") === "canceled") &&
      <p role="status" className="rounded-lg border border-line bg-canvas p-4 text-sm text-ink">You left the payment page. Nothing was charged.</p>}
    {(isError || plansError) && <Notice tone="error">Unable to load billing information. <button className="underline" onClick={() => { refetch(); refetchPlans(); }}>Retry</button></Notice>}
    {isLoading ? <div className="h-44 jh-skeleton rounded-2xl" aria-label="Loading billing information"/> : profile && <section className="rounded-2xl border border-line bg-white shadow-sm p-5 sm:p-6" aria-label="Current subscription">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-sm text-ink-soft">Current plan</p><h2 className="mt-1 text-2xl font-semibold text-ink">{profile.plan.name}</h2>
          <p className="mt-1 text-sm text-ink-soft">{profile.subscription.paid ? `${profile.subscription.status} · paid until ${new Date(profile.subscription.paidThrough!).toLocaleDateString()}` : "Free plan · upgrades activate after verified payment"}{profile.subscription.cancelAtPeriodEnd && profile.subscription.paid ? " · Cancellation scheduled for period end" : scheduled ? ` · Changes to ${scheduled.name} at renewal` : ""}</p></div>
        {owner && profile.subscription.paid && <Button variant="outline" disabled={!!busy} onClick={() => execute({ action: "portal" })}><CreditCard className="mr-2 inline h-4 w-4"/>{busy === "portal" ? "Opening…" : "Manage in Stripe"}</Button>}
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {[{ label:"Published + scheduled slots", value:profile.usage.activeJobs, max:profile.usage.limits.activeJobs },
          { label:"Reserved team seats", value:profile.usage.teamSeats, max:profile.usage.limits.teamSeats },
          { label:"Available sponsor credits", value:profile.usage.creditBalance, max: null },
          { label:"Skill tests sent this month", value:profile.usage.skillTests ?? 0, max:profile.usage.limits.skillTests ?? null },
          { label:"Offers to talk this month", value:profile.usage.talentOffers ?? 0, max:profile.usage.limits.talentOffers ?? null },
          { label:"Event booths this month", value:profile.usage.eventBooths ?? 0, max:profile.usage.limits.eventBooths ?? null }].map(item =>
          <div key={item.label} className="rounded-lg border border-line bg-canvas p-4"><p className="text-xs text-ink-soft">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold text-ink">{item.value}{item.max !== null && <span className="text-sm font-normal text-ink-soft"> / {limitText(item.max)}</span>}</p></div>)}
      </div>
      {(profile.usage.quotaOverage || 0) > 0 && <Notice tone="warning" className="mt-4">Your existing listings exceed the current plan by {profile.usage.quotaOverage}. They remain intact; new publishing is paused until capacity is available or the plan is upgraded.</Notice>}
      <p className="mt-3 text-xs text-ink-soft">{profile.usage.openJobs ?? 0} open for applications · {profile.usage.scheduledJobs ?? 0} scheduled · {profile.usage.publishedJobs ?? 0} published in total (including expired)</p>
      {!owner && <p className="mt-4 text-sm text-ink-soft">Only the company owner can purchase plans, sponsor jobs or manage billing details.</p>}
    </section>}
    <section className="space-y-4" aria-labelledby="plan-heading"><div><h2 id="plan-heading" className="text-xl font-semibold text-ink">Choose your plan</h2>
      <p className="mt-1 text-sm text-ink-soft">Prices are per month, in US dollars.</p></div>
      {!plansLoading && (plansData?.data.plans || []).filter(plan => plan.priceCents !== null && plan.priceCents > 0 && !plan.enterprise).length === 0 &&
        <Notice tone="warning">Paid plans are not yet published. Contact the platform administrator to enable upgrades.</Notice>}
      {plansLoading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map(i=><div key={i} className="h-64 jh-skeleton rounded-2xl"/>)}</div> :
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[...(plansData?.data.plans || [])].sort((a, b) => Number(!!a.enterprise) - Number(!!b.enterprise) || (a.priceCents || 0) - (b.priceCents || 0)).map(plan => {
        const current = profile?.plan.key === plan.key && profile?.plan.version === plan.version;
        return <article key={`${plan.key}-${plan.version}`} className={`flex flex-col rounded-xl border bg-white p-5 ${current ? "border-ink ring-1 ring-brand/20" : "border-line"}`}>
          <div className="flex items-center justify-between"><h3 className="text-lg font-semibold text-ink">{plan.name}</h3>{current && <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">Current</span>}</div>
          <p className="mt-1 min-h-10 text-sm text-ink-soft">{plan.description}</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{plan.enterprise ? "Custom" : money(plan.priceCents || 0)}{!plan.enterprise && <span className="ml-1 text-sm font-normal text-ink-soft">/month</span>}</p>
          <div className="mt-5 space-y-2 text-sm text-ink">
            <p><Check className="mr-2 inline h-4 w-4 text-ink-soft"/>{limitText(plan.limits.activeJobs)} {plan.limits.activeJobs === 1 ? "open job" : "open jobs"} at a time</p>
            <p><Check className="mr-2 inline h-4 w-4 text-ink-soft"/>{limitText(plan.limits.teamSeats)} {plan.limits.teamSeats === 1 ? "person" : "people"} in the team</p>
            {plan.limits.monthlyCredits > 0 && <p><Check className="mr-2 inline h-4 w-4 text-ink-soft"/>{plan.limits.monthlyCredits} free {plan.limits.monthlyCredits === 1 ? "week" : "weeks"} of promoting a job each month</p>}
            {([["suggestedCandidates", "suggested candidates per job"], ["skillTests", "skill tests a month"], ["talentOffers", "offers to talk a month"], ["eventBooths", plan.limits.eventBooths === 1 ? "event booth a month" : "event booths a month"]] as const).map(([key, label]) => plan.limits[key] !== undefined &&
              <p key={key}><Check className="mr-2 inline h-4 w-4 text-ink-soft"/>{limitText(plan.limits[key])} {label}</p>)}
            {plan.features.map((item,i)=><p key={i}><Check className="mr-2 inline h-4 w-4 text-ink-soft"/>{item}</p>)}
          </div>
          <div className="mt-auto pt-6">{plan.enterprise ? <p className="text-xs text-ink-soft">Contact the platform administrator for an enterprise contract.</p> :
            current && owner && ending ? <Button variant="outline" disabled={!!busy} onClick={() => execute({ action: "downgrade", planKey: plan.key })}>{busy === plan.key ? "Saving…" : `Keep ${plan.name}`}</Button> :
            current ? <span className="block rounded-lg bg-canvas px-4 py-2.5 text-center text-sm text-ink-soft">Your current plan</span> :
            owner && profile?.subscription.paid && (plan.priceCents || 0) < currentPrice ? <Button variant="outline"
              disabled={!!busy || scheduled?.key === plan.key || (plan.priceCents === 0 && !!profile.subscription.cancelAtPeriodEnd)} onClick={() => switchLater(plan)}>
              {busy === plan.key ? "Saving…" : scheduled?.key === plan.key || (plan.priceCents === 0 && profile.subscription.cancelAtPeriodEnd) ? "Starts at renewal" : `Switch to ${plan.name} at renewal`}</Button> :
            plan.priceCents === 0 ? <span className="block rounded-lg bg-canvas px-4 py-2.5 text-center text-sm text-ink-soft">Included by default</span> :
            <button className={`${primary} w-full`} disabled={!owner || !!busy || !profile || (profile.subscription.paid && ((plan.priceCents || 0) <= currentPrice || ending))}
              onClick={() => execute({ action: profile?.subscription.paid ? "upgrade" : "checkout", planKey: plan.key })}>
              {busy === plan.key ? "Processing…" : profile?.subscription.paid ? (plan.priceCents || 0) <= currentPrice ? "Not available" : ending ? `Keep ${profile.plan.name} first to upgrade` : `Upgrade to ${plan.name}` : `Choose ${plan.name}`}
            </button>}
          </div>
        </article>;
      })}</div>}
    </section>
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-line bg-white shadow-sm p-5"><div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-ink-soft"/><h2 className="font-semibold text-ink">Billing history</h2></div>
        <p className="mt-1 text-xs text-ink-soft">Verified invoices, most recent first.</p>
        <div className="mt-4 space-y-3">{profile?.invoices.length ? profile.invoices.map(row => <div key={row._id} className="flex items-center justify-between gap-3 border-t border-line pt-3 text-sm">
          <div><p className="font-medium text-ink">{row.planKey} v{row.planVersion} · {money(row.amountPaidCents)}</p><p className="text-xs text-ink-soft">{new Date(row.paidAt).toLocaleDateString()}</p></div>
          {row.invoiceUrl?.startsWith("https://") && <a href={row.invoiceUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 hover:underline">Invoice <ArrowUpRight className="inline h-4 w-4"/></a>}
        </div>) : <p className="text-sm text-ink-soft">No paid invoices yet.</p>}</div>
      </div>
      <div className="rounded-2xl border border-line bg-white shadow-sm p-5"><div className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-ink-soft"/><h2 className="font-semibold text-ink">Sponsored hiring</h2></div>
        <p className="mt-2 text-sm text-ink-soft">Promote published jobs from <Link href="/recruiter/jobs" className="font-medium text-brand-700 underline">Job listings</Link>. Every sponsored result is labeled. A credit covers 7 days; paid options are $15 for 7 days or $39 for 30 days.</p>
        <div className="mt-4 space-y-3">{profile?.promotions.length ? profile.promotions.slice(0,6).map(promo => <div key={promo._id} className="flex items-center justify-between gap-3 border-t border-line pt-3 text-sm">
          <p className="text-ink">{promo.durationDays} days · {promo.source}</p><span className="text-xs capitalize text-ink-soft">{promo.status}{promo.endsAt ? ` · ${new Date(promo.endsAt).toLocaleDateString()}` : ""}</span>
        </div>) : <p className="text-sm text-ink-soft">No sponsorships purchased yet.</p>}</div>
      </div>
    </section>
  </div></RecruiterLayout>;
}
