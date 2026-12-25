"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Clock, Eye, FileText, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { SecureAssetLink } from "@/src/components/assets/SecureAssetLink";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import { Fact } from "@/src/components/public/DetailHeader";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { waitingTime } from "@/src/lib/companyInsights";
import { jobWord } from "@/src/lib/jobPresentation";
import { stageOf } from "@/src/lib/stages";
import { truncate } from "@/src/lib/truncate";
import { useGetUserApplicationsQuery } from "@/src/redux/features/applications/applicationsApi";
import { useCreateCheckoutSessionMutation, useGetBoostOfferQuery } from "@/src/redux/features/stripe/stripeApi";

const CLOSED = ["hired", "rejected"];
const VIEWS = [{ value: "all", label: "All" }, { value: "open", label: "In progress" }, { value: "closed", label: "Finished" }] as const;
const day = (value: string) => new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" });

export default function AppliedJobs() {
  const { data: applications = [], isLoading, isError, refetch } = useGetUserApplicationsQuery();
  const { data: price } = useGetBoostOfferQuery();
  const [startCheckout, { isLoading: opening }] = useCreateCheckoutSessionMutation();
  const [view, setView] = useState<(typeof VIEWS)[number]["value"]>("all");
  const router = useRouter();
  const highlight = async (applicationId: string) => {
    try {
      const { data } = await startCheckout({ applicationId }).unwrap();
      if (data.checkoutUrl) window.location.assign(data.checkoutUrl);
      else if (data.status === "verifying") router.push(`/applied-successfully?session_id=${encodeURIComponent(data.sessionId)}`);
      else toast.error("The payment page is not available. Your application stays as it is.");
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "The payment page could not be opened. Your application is saved.")); }
  };

  if (isLoading) return <TableLoading rows={4} />;
  if (isError) return <ErrorState title="Your applications could not be loaded" description="Check your connection and try again." onRetry={() => void refetch()} />;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = (applications as any[]).filter((row) => row.job_id);
  if (!rows.length) return <EmptyState icon={<FileText size={22} aria-hidden="true" />} title="No applications yet" description="When you apply for a job, you can follow it here." actionLabel="Find jobs" actionHref="/job" />;
  const inView = (status: string, name: string) => name === "all" || CLOSED.includes(status) === (name === "closed");
  const shown = rows.filter((row) => inView(row.status, view));
  return (
    <div className="space-y-5">
      <Tabs value={view} onValueChange={(value) => setView(value as typeof view)}><TabsList aria-label="Which applications to show">{VIEWS.map(({ value, label }) =>
        <TabsTrigger key={value} value={value}>{label} <span className="text-ink-soft">{rows.filter((row) => inView(row.status, value)).length}</span></TabsTrigger>)}</TabsList></Tabs>
      {!shown.length && <EmptyState title="Nothing here" description="Choose another view to see your applications." />}
      <ul className="space-y-4">{shown.map((app) => { const job = app.job_id, company = job.company?.companyName || "Company", stage = stageOf(app.status); return (
        <li key={app._id} className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start gap-4"><CompanyLogo name={company} src={job.company?.companyLogo} className="size-12" />
            <div className="min-w-0 flex-1 basis-48"><h2 className="text-lg font-semibold text-ink"><Link href={`/job/${job._id}`} className="hover:underline">{job.title}</Link></h2><p className="text-sm text-ink-soft">{company}{job.type ? ` · ${jobWord(job.type)}` : ""}</p></div>
            <Badge variant={stage.badge}>{stage.label}</Badge></div>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
            <Fact icon={CalendarDays}>Applied {day(app.createdAt)}</Fact>
            {app.viewedAt && app.status === "applied" && <Fact icon={Eye}>Viewed {day(app.viewedAt)}</Fact>}
            {app.usualReply && !CLOSED.includes(app.status) && <Fact icon={Clock}>Usually replies in {waitingTime(app.usualReply.medianHours)}</Fact>}
            {app.boostPaymentStatus === "paid" && app.paid_amount > 0 && <Fact icon={Sparkles}>Highlighted for ${app.paid_amount.toFixed(2)}</Fact>}
            {app.boostPaymentStatus === "refunded" && <Fact icon={Sparkles}>Highlight payment returned</Fact>}
          </ul>
          {app.employer_message && <div className="mt-4 rounded-xl bg-brand-50 p-4 text-sm leading-6 text-ink"><p className="font-semibold">Message from the employer</p><p className="mt-1 whitespace-pre-wrap">{app.employer_message}</p></div>}
          {app.cover_letter && <p className="mt-4 text-sm leading-6 text-ink-soft"><span className="font-medium text-ink">Your letter:</span> {truncate(app.cover_letter, 160)}</p>}
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Button asChild variant="outline" size="sm"><Link href={`/job/${job._id}`}>View job</Link></Button>
            {app.resume_url && <Button asChild variant="outline" size="sm"><SecureAssetLink reference={app.resume_url}><FileText />Resume you sent</SecureAssetLink></Button>}
            {!["paid", "refunded"].includes(app.boostPaymentStatus) && app.status !== "offer" && !CLOSED.includes(app.status) && price?.data.available && typeof price.data.priceCents === "number" &&
              <Button variant="ghost" size="sm" disabled={opening} onClick={() => void highlight(app._id)}><Sparkles />{app.boostPaymentStatus === "pending" ? "Finish highlight payment" : "Highlight"} · ${(price.data.priceCents / 100).toFixed(2)}</Button>}
          </div>
        </li>); })}</ul>
    </div>
  );
}
