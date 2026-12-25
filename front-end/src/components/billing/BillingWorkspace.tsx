"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Meter, Panel, Rows, Ticks } from "@/src/components/public/blocks";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Notice } from "@/src/components/ui/notice";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { counted } from "@/src/lib/stages";
import { cn } from "@/lib/utils";
import { useBillingActionMutation, useBillingDashboardQuery, usePublicPlansQuery, type BillingDashboard, type BillingPlan } from "@/src/redux/features/billing/billingApi";

const UNLIMITED = 100_000;
const money = (cents: number, whole = false) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", ...(whole && cents % 100 === 0 ? { maximumFractionDigits: 0 } : {}) }).format(cents / 100);
const day = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const many = (value: number, one: string, more = `${one}s`) => value >= UNLIMITED ? `Unlimited ${more}` : `${value.toLocaleString("en-US")} ${value === 1 ? one : more}`;
const included = ({ limits, features }: BillingPlan) => [many(limits.activeJobs, "open job"), many(limits.teamSeats, "person in the team", "people in the team"),
  ...(limits.suggestedCandidates !== undefined ? [`${many(limits.suggestedCandidates, "suggested person", "suggested people")} for each job`] : []), ...(limits.skillTests !== undefined ? [`${many(limits.skillTests, "skill test")} a month`] : []),
  ...(limits.talentOffers !== undefined ? [`${many(limits.talentOffers, "offer to talk", "offers to talk")} a month`] : []), ...(limits.eventBooths !== undefined ? [`${many(limits.eventBooths, "event booth")} a month`] : []),
  ...(limits.monthlyCredits > 0 ? [`${counted(limits.monthlyCredits, "free week")} of promoting a job each month`] : []), ...features];

function Usage({ profile }: { profile: BillingDashboard }) {
  const { usage, plan, subscription } = profile, { limits } = usage, later = subscription.scheduledPlan;
  const rows: Array<[string, number, number | undefined]> = [["Open jobs", usage.activeJobs, limits.activeJobs], ["People in the team", usage.teamSeats, limits.teamSeats], ["Skill tests this month", usage.skillTests ?? 0, limits.skillTests],
    ["Offers to talk this month", usage.talentOffers ?? 0, limits.talentOffers], ["Event booths this month", usage.eventBooths ?? 0, limits.eventBooths]];
  const until = subscription.paidThrough ? day(subscription.paidThrough) : "";
  return <Panel className="gap-5" title={plan.priceCents ? `${plan.name}, ${money(plan.priceCents, true)} a month` : `${plan.name}, free`} note={!subscription.paid ? "You pay nothing. A bigger plan starts as soon as your payment is confirmed." : subscription.cancelAtPeriodEnd ? `Paid until ${until}. It ends then.` : later ? `Paid until ${until}. After that you have ${later.name}.` : `Paid until ${until}`}>
    <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">{rows.flatMap(([name, value, max]) => max === undefined ? [] : [<div key={name} className="flex flex-col gap-2"><div className="flex justify-between gap-3 text-sm text-ink"><dt>{name}</dt><dd className="font-bold tabular-nums">{max >= UNLIMITED ? value : `${value} of ${max.toLocaleString("en-US")}`}</dd></div><Meter label={name} value={max >= UNLIMITED ? 0 : value} max={max} /></div>])}
      <div className="flex flex-col gap-2"><div className="flex justify-between gap-3 text-sm text-ink"><dt>Free weeks of promotion</dt><dd className="font-bold tabular-nums">{usage.creditBalance} left</dd></div><Meter label="Free weeks of promotion left" value={usage.creditBalance} max={Math.max(limits.monthlyCredits, usage.creditBalance) + 0.01} /></div></dl>
    {(usage.quotaOverage || 0) > 0 && <Notice tone="warning">You have {counted(usage.quotaOverage!, "open job")} more than this plan allows. They stay online, but you can only publish a new one after closing some or moving up.</Notice>}</Panel>;
}

export default function BillingWorkspace() { return <RecruiterLayout><Billing /></RecruiterLayout>; }
function Billing() {
  const search = useSearchParams(), returned = [search.get("checkout"), search.get("promotion")], [busy, setBusy] = useState("");
  const { data: plansData, isLoading: plansLoading, isError: plansError, refetch: refetchPlans } = usePublicPlansQuery(), { data, isLoading, isError, isFetching, refetch } = useBillingDashboardQuery(undefined, { refetchOnMountOrArgChange: true });
  const [act] = useBillingActionMutation(), profile = data?.data, owner = profile?.teamRole === "owner", currentPrice = profile?.plan.priceCents || 0, scheduled = profile?.subscription.scheduledPlan;
  const ending = !!profile?.subscription.paid && (!!scheduled || !!profile.subscription.cancelAtPeriodEnd), plans = [...(plansData?.data.plans || [])].sort((a, b) => Number(!!a.enterprise) - Number(!!b.enterprise) || (a.priceCents || 0) - (b.priceCents || 0));
  const reload = () => { void refetch(); void refetchPlans(); };
  const execute = async (action: { action: "checkout" | "upgrade" | "downgrade"; planKey: string } | { action: "portal" }) => {
    setBusy(action.action === "portal" ? "portal" : action.planKey);
    try {
      const { data: result } = await act(action).unwrap(), destination = result.checkoutUrl || result.portalUrl;
      if (!destination && (result.status === "verifying" || action.action === "downgrade")) {
        toast.success(action.action === "downgrade" ? result.message || "Your plan change is saved" : "Asked for. The bigger plan starts when Stripe confirms the payment.");
        await refetch(); setBusy(""); return;
      }
      if (!destination) throw new Error("The payment page did not open. Try again.");
      // Paying happens at Stripe. Coming back alone does not change the plan.
      window.location.assign(destination);
    } catch (error: unknown) { toast.error(apiErrorMessage(error, error instanceof Error ? error.message : "The payment page did not open. Try again.")); setBusy(""); }
  };
  const switchLater = async (plan: BillingPlan) => { if (await confirmAction({ title: `Change to ${plan.name}?`, description: `You keep ${profile?.plan.name} until the time you paid for is over.`, confirmLabel: `Change to ${plan.name}` })) void execute({ action: "downgrade", planKey: plan.key }); };
  const choice = (plan: BillingPlan, current: boolean) => {
    const price = plan.priceCents || 0, free = plan.priceCents === 0, look = { className: "w-full", disabled: !!busy, loading: busy === plan.key };
    if (plan.enterprise) return <p className="text-note text-ink-soft">Write to us and we make an agreement that fits.</p>;
    if (current) return owner && ending ? <Button {...look} variant="outline" onClick={() => void execute({ action: "downgrade", planKey: plan.key })}>Keep {plan.name}</Button>
      : owner && profile?.subscription.paid ? <Button {...look} loading={busy === "portal"} variant="outline" onClick={() => void execute({ action: "portal" })}>Manage plan</Button> : <Button {...look} variant="outline" disabled>This is your plan</Button>;
    if (!profile || !owner) return <Button {...look} variant="outline" disabled>Only the owner can choose</Button>;
    if (profile.subscription.paid && price < currentPrice) { const waits = scheduled?.key === plan.key || (free && !!profile.subscription.cancelAtPeriodEnd); return <Button {...look} variant="outline" disabled={!!busy || waits} onClick={() => void switchLater(plan)}>{waits ? "Starts after this period" : `Change to ${plan.name}`}</Button>; }
    if (free) return <Button {...look} variant="outline" disabled>Yours without paying</Button>;
    return <Button {...look} disabled={!!busy || (profile.subscription.paid && (price <= currentPrice || ending))} onClick={() => void execute({ action: profile?.subscription.paid ? "upgrade" : "checkout", planKey: plan.key })}>{ending ? `Keep ${profile.plan.name} first` : `Move up to ${plan.name}`}</Button>;
  };
  return <div className="flex flex-col gap-6">
    <PageHeader title="Plans and billing" action={owner && profile.subscription.paid && <Button variant="outline" loading={busy === "portal"} disabled={!!busy} onClick={() => void execute({ action: "portal" })}><ExternalLink />Manage payment in Stripe</Button>} />
    {returned.includes("returned") && <Notice tone="warning">Stripe is confirming your payment. <button type="button" disabled={isFetching} onClick={reload} className="cursor-pointer font-bold underline underline-offset-4">Look again</button></Notice>}
    {returned.includes("canceled") && <Notice>You left the payment page. You paid nothing.</Notice>}
    <ListState loading={isLoading} error={isError || plansError} retry={reload} what="your plan" />
    {profile && <Usage profile={profile} />}{profile && !owner && <Notice>Only the owner of your company can change the plan or promote a job for money.</Notice>}
    <section aria-labelledby="plans" className="flex flex-col gap-4"><h2 id="plans" className="text-window font-bold tracking-[-.02em] text-ink">Change your plan</h2>
      <ListState loading={plansLoading} error={false} retry={reload} what="plans" />
      {!plansLoading && !plansError && !plans.some((plan) => !plan.enterprise && (plan.priceCents || 0) > 0) && <Notice tone="warning">There are no paid plans to choose from yet.</Notice>}
      {plans.length > 0 && <div className="overflow-hidden rounded-3xl border border-line bg-line shadow-sm"><div className={cn("-mr-px -mb-px grid gap-px sm:grid-cols-2", plans.length === 3 ? "xl:grid-cols-3" : plans.length > 3 && "xl:grid-cols-4")}>{plans.map((plan) => { const current = profile?.plan.key === plan.key && profile.plan.version === plan.version; return <article key={`${plan.key}-${plan.version}`} className={cn("flex flex-col gap-4.5 px-6 py-7", current ? "bg-brand-50" : "bg-white")}>
        <div className="flex items-center justify-between gap-3"><h3 className="text-xl font-bold tracking-[-.015em] text-ink">{plan.name}</h3>{current && <Badge variant="brand">Your plan</Badge>}</div>{plan.description && <p className="text-note text-ink-soft">{plan.description}</p>}
        <p className="text-headline leading-none font-bold tracking-[-.03em] text-ink">{plan.enterprise ? "Custom" : money(plan.priceCents || 0, true)}{!plan.enterprise && <span className="text-sm font-medium tracking-normal text-ink-soft"> a month</span>}</p>{choice(plan, current)}<Ticks items={included(plan)} className="text-sm" /></article>; })}</div></div>}</section>
    {profile && <Panel title="Invoices">{profile.invoices.length ? <Rows className="*:py-3.5 *:first:pt-0 *:last:pb-0">{profile.invoices.map((row) => <li key={row._id} className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-field font-bold text-ink">{day(row.paidAt)}</p><p className="text-note text-ink-soft">{plans.find((plan) => plan.key === row.planKey)?.name || row.planKey}</p></div>
      <div className="flex items-center gap-3.5"><span className="text-field font-bold text-ink">{money(row.amountPaidCents)}</span><Badge variant="success">Paid</Badge>{row.invoiceUrl?.startsWith("https://") && <Button asChild variant="outline"><a href={row.invoiceUrl} target="_blank" rel="noopener noreferrer" aria-label={`Invoice of ${day(row.paidAt)}`}><ExternalLink />Open</a></Button>}</div></li>)}</Rows>
      : <p className="text-field text-ink-soft">No invoices yet. They appear here after your first payment.</p>}</Panel>}
  </div>;
}
