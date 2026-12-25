"use client";
import { Building2, BriefcaseBusiness, Banknote, CreditCard, Flag, LifeBuoy, Star, Users, Webhook } from "lucide-react";
import { TimeBars } from "@/src/components/dashboard/charts";
import { DashboardLoading, Panel, Quiet, StatTile, TodoList, type Todo } from "@/src/components/dashboard/parts";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { useAuth } from "@/src/hooks/useAuth";
import { dollars } from "@/src/lib/adminRecords";
import { counted, fillDays } from "@/src/lib/stages";
import { useOperationsOverviewQuery, type OpsOverview } from "@/src/redux/features/operations/operationsApi";

const todos = ({ attention }: OpsOverview): Todo[] => [
  attention.pendingReports > 0 && { href: "/admin/reports", icon: Flag, title: `Look at ${counted(attention.pendingReports, "abuse report")}`, text: "Open or being checked" },
  attention.pendingReviews > 0 && { href: "/admin/reviews?status=pending", icon: Star, title: `Check ${counted(attention.pendingReviews, "company review")}`, text: "Not public until you decide" },
  attention.pendingVerification > 0 && { href: "/admin/companies?status=pending", icon: Building2, title: `Verify ${counted(attention.pendingVerification, "company", "companies")}`, text: "They asked for the verified badge" },
  attention.openSupport > 0 && { href: "/admin/support", icon: LifeBuoy, title: `Answer ${counted(attention.openSupport, "support request")}`, text: "Open or in progress" },
  attention.failedStripeEvents > 0 && { href: "/admin/stripe-events?status=failed", icon: Webhook, title: `Retry ${counted(attention.failedStripeEvents, "Stripe event")}`, text: "A payment may not be recorded yet" },
  attention.pastDue > 0 && { href: "/admin/subscriptions?status=past_due", icon: CreditCard, title: `${counted(attention.pastDue, "payment")} late`, text: "Stripe tries again by itself" },
].filter((item) => !!item);

function Overview({ data }: { data: OpsOverview }) {
  const { totals, last30Days: month } = data;
  return <div className="jh-rise space-y-6">
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <StatTile href="/admin/users" icon={Users} label="Accounts" value={totals.users} note={`${month.newUsers} new in the last 30 days`} />
      <StatTile href="/admin/companies" icon={Building2} label="Companies" value={totals.companies} note="See all companies" />
      <StatTile href="/admin/jobs" icon={BriefcaseBusiness} label="Jobs" value={totals.jobs} note={`${month.sponsoredJobs} sponsored now`} />
      <StatTile href="/admin/invoices" icon={Banknote} label="Paid in 30 days" value={dollars(month.paidUsdCents)} note={counted(month.paidInvoices, "invoice")} />
    </div>
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <Panel title="Waiting for you"><TodoList items={todos(data)} done="Nothing to check right now." /></Panel>
      <Panel title="Applications in the last 30 days"><p className="-mt-3 mb-5 text-sm text-ink-soft">{month.newApplications} in this time, {totals.applications} since the start</p>
        {month.newApplications ? <TimeBars rows={fillDays(data.applicationsPerDay, data.generatedAt, 30)} label="Applications each day" /> : <Quiet icon={BriefcaseBusiness}>Nobody applied in this time.</Quiet>}</Panel>
    </div>
    <p className="text-sm text-ink-soft">Paid amounts are dollar invoices for plans, without refunded ones. Stripe has the final figures.</p>
  </div>;
}
export default function AdminOverview() {
  const { user } = useAuth(), { data, isError, refetch } = useOperationsOverviewQuery(undefined, { refetchOnMountOrArgChange: true });
  return <div className="space-y-6"><PageHeader kicker="Overview" title={`Hello, ${user?.name?.split(" ")[0] || "there"}`}>How JobHub is doing, and what needs a decision.</PageHeader>
    {data ? <Overview data={data.data} /> : isError ? <ErrorState title="Could not load the overview" description="Check your connection and try again." onRetry={() => void refetch()} /> : <DashboardLoading />}</div>;
}
