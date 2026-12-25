"use client";
import Link from "next/link";
import { Building2, Flag, LifeBuoy, Star, type LucideIcon } from "lucide-react";
import Timeline from "@/src/components/common/Timeline";
import { DayArea } from "@/src/components/dashboard/charts";
import { DashboardLoading } from "@/src/components/dashboard/parts";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Pairs, Panel, Strip, textLink } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { TARGETS, decisionAbout, decisionName, shortDollars } from "@/src/lib/adminRecords";
import { clockTime, fullDay, pastDay, shortPast } from "@/src/lib/dates";
import { counted, fillDays } from "@/src/lib/stages";
import { useOperationsOverviewQuery, type OpsOverview } from "@/src/redux/features/operations/operationsApi";

/** What waits for a decision, with a word about it. */
const waiting = ({ attention: now }: OpsOverview): Array<{ href: string; icon: LucideIcon; title: string; text: string }> => [
  { href: "/admin/reviews", icon: Star, title: now.pendingReviews ? `${counted(now.pendingReviews, "review")} to read` : "No reviews to read", text: now.oldestReview ? `The oldest came ${pastDay(now.oldestReview)}` : "You have read them all" },
  { href: "/admin/companies", icon: Building2, title: now.pendingVerification === 1 ? "1 company wants the badge" : now.pendingVerification ? `${now.pendingVerification} companies want the badge` : "Nobody waits for the badge", text: now.asking.length ? `${now.asking.join(", ")}${now.pendingVerification > now.asking.length ? ` and ${now.pendingVerification - now.asking.length} more` : ""}` : "Every request is answered" },
  { href: "/admin/reports", icon: Flag, title: now.pendingReports ? counted(now.pendingReports, "abuse report") : "No abuse reports", text: now.newestReport ? `About ${TARGETS[now.newestReport.targetKind] || "something"}, new ${pastDay(now.newestReport.createdAt)}` : now.pendingReports ? "All of them are being checked" : "Nothing to look at" },
  { href: "/admin/support", icon: LifeBuoy, title: now.openSupport ? counted(now.openSupport, "support request") : "No support requests", text: now.answering ? `${now.answering} ${now.answering === 1 ? "is" : "are"} being answered` : now.openSupport ? "Nobody has answered yet" : "Everyone has an answer" },
];
function Overview({ data }: { data: OpsOverview }) {
  const { totals, attention, last30Days: month, liveEvent } = data, amount = (count: number) => count.toLocaleString("en-US");
  return <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{waiting(data).map(({ href, icon: Icon, title, text }) => <Link key={href} href={href} className="flex flex-col gap-4.5 rounded-2xl border border-line bg-white p-5.5 shadow-sm transition-colors hover:border-line-strong"><Icon aria-hidden="true" strokeWidth={1.8} className="size-6.5 text-brand" /><span className="flex min-w-0 flex-col gap-1"><span className="text-lg leading-snug font-bold text-ink">{title}</span><span className="text-note text-ink-soft">{text}</span></span></Link>)}</div>
    <Strip items={[["Accounts", amount(totals.users), `${amount(month.newUsers)} new in 30 days`], ["Companies", amount(totals.companies), `${amount(totals.verified)} verified`], ["Open jobs", amount(totals.openJobs), `${amount(totals.sponsored)} promoted`], ["Paid for plans", shortDollars(month.paidUsdCents), "In 30 days, without refunds"]]} />
    <Columns main={<Panel title="Applications" note="Each point is one day, last 30 days"><DayArea rows={fillDays(data.applicationsPerDay, data.generatedAt, 30)} label="Applications each day" /></Panel>}
      side={<><Panel title="Last decisions" action={<Link href="/admin/audit" className={`text-sm ${textLink}`}>See all</Link>}>{data.decisions.length ? <Timeline items={data.decisions.map((row) => { const when = shortPast(row.createdAt!); return { title: decisionName(row), when: when.startsWith("Today") ? clockTime(row.createdAt!) : when, text: `${decisionAbout(row)}, by ${row.actor}` }; })} /> : <p className="text-field text-ink-soft">No decisions yet.</p>}</Panel>
        <Panel title="Running now"><Pairs items={[["Hiring event", liveEvent ? <Link href={`/events/${liveEvent._id}`} className="underline-offset-4 hover:underline">{liveEvent.title}</Link> : "None"], ["Late payments", String(attention.pastDue)], ["Failed Stripe events", String(attention.failedStripeEvents)]]} />
          {attention.failedStripeEvents > 0 && <Button asChild variant="outline" className="w-full"><Link href="/admin/stripe-events">{attention.failedStripeEvents === 1 ? "See the failed event" : "See the failed events"}</Link></Button>}</Panel></>} /></>;
}
export default function AdminOverview() {
  const { data, isError, refetch } = useOperationsOverviewQuery(undefined, { refetchOnMountOrArgChange: true });
  return <div className="flex flex-col gap-6"><PageHeader title="What needs you today">{fullDay(data?.data.generatedAt || new Date())}</PageHeader>
    {data ? <Overview data={data.data} /> : isError ? <ErrorState title="Could not load the overview" description="Check your connection and try again." onRetry={() => void refetch()} /> : <DashboardLoading />}</div>;
}
