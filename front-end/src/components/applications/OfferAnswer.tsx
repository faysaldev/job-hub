"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, FileText } from "lucide-react";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import StageLine from "@/src/components/common/StageLine";
import { DashboardLoading } from "@/src/components/dashboard/parts";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import SalaryRange, { payScale, yearly } from "@/src/components/matching/SalaryRange";
import { Columns, Pairs, Panel, Who, textLink } from "@/src/components/public/blocks";
import { Badge } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Notice } from "@/src/components/ui/notice";
import { useApplication } from "@/src/hooks/useApplication";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { SecureAssetLink } from "@/src/components/assets/SecureAssetLink";
import { amount, CONTRACT_WORDS, offerOpen, PAID_FOR, storyStep, storyTag, trialText } from "@/src/lib/applicationStory";
import { confirmAction } from "@/src/lib/confirm";
import { dayMonth, fullDay } from "@/src/lib/dates";
import { jobPay, jobWord } from "@/src/lib/jobPresentation";
import { useUpdateATSMutation, type ApplicationPage } from "@/src/redux/features/applications/applicationsApi";
import { useGetSalaryInsightsQuery } from "@/src/redux/features/matching/matchingApi";

function BeforeYouAnswer({ application, currency }: { application: ApplicationPage; currency: string }) {
  const category = application.job_id?.category, subcategory = application.job_id?.subcategory;
  const { data } = useGetSalaryInsightsQuery({ currency, ...(category ? { category } : {}), ...(subcategory ? { subcategory } : {}) }, { skip: !category });
  const overall = data?.overall, pay = overall && overall.low < overall.high ? overall : undefined, params = new URLSearchParams({ ...(category ? { category } : {}), ...(subcategory ? { subcategory } : {}) });
  return <Panel title="Before you answer"><p className="text-field leading-relaxed text-ink">{pay ? `Similar jobs in ${(subcategory || category || "").toLowerCase()} pay between ${yearly(pay.low, currency)} and ${yearly(pay.high, currency)}.` : "See what other jobs of this kind pay."}</p>
    {pay && <SalaryRange pay={pay} currency={currency} {...payScale([pay])} />}<Link href={`/salaries${params.size ? `?${params}` : ""}`} className={`self-start text-sm ${textLink}`}>See salaries</Link></Panel>;
}

export default function OfferAnswerPage() { return <JobSeekerLayout><Offer id={String(useParams().id)} /></JobSeekerLayout>; }
function Offer({ id }: { id: string }) {
  const { application: row, company, status, retry, message, opening } = useApplication(id);
  const [respond, { isLoading }] = useUpdateATSMutation();
  if (status === "error") return <ErrorState title="This offer could not be loaded" description="Check your connection and try again." onRetry={retry} />;
  if (status === "missing" || (row && !row.offer?.sentAt)) return <EmptyState title="No offer here" description="The employer has not sent one, or it belongs to another account." actionLabel="My applications" actionHref="/job-seeker/applications" />;
  if (!row?.offer) return <DashboardLoading />;
  const { offer, job_id: job } = row, open = offerOpen(offer) && row.status === "offer" && !row.isWithdrawn, sender = offer.sentBy?.name || company, tag = storyTag(row, dayMonth), { at, stopped } = storyStep(row);
  const answer = async (decision: "accepted" | "declined") => {
    if (!await confirmAction(decision === "accepted" ? { title: "Accept this offer?", description: `We tell ${sender} at once.`, confirmLabel: "Accept the offer" }
      : { title: "Decline this offer?", description: `${company} is told, and you cannot undo this.`, confirmLabel: "Decline", danger: true })) return;
    try { await respond({ applicationId: row._id, body: { action: "offer-response", decision } }).unwrap(); toast.success(`${decision === "accepted" ? "Offer accepted" : "Offer declined"}. We told ${company}.`); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "Your answer was not sent. Please try again.")); }
  };
  return <div className="flex flex-col gap-6">
    <PageHeader title={`Your offer from ${company}`}>{open ? `Answer before ${fullDay(offer.expiresAt)}.` : offer.respondedAt ? `You answered on ${dayMonth(offer.respondedAt)}.` : `It ended on ${dayMonth(offer.expiresAt)}.`}</PageHeader>
    <Columns main={<Panel className="gap-5.5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3"><Who picture={<CompanyLogo name={company} src={job?.company?.companyLogo} className="size-14" />} name={<Link href={job ? `/job/${job._id}` : "/job"} className="text-tile hover:text-brand">{job?.title || "Your job"}</Link>} note={[company, job?.location].filter(Boolean).join(", ")} />
        <Badge variant={open ? "warning" : tag.tone}>{open ? "Waiting for your answer" : tag.text}</Badge></div>
      <div className="space-y-0.5"><p className="text-note text-ink-soft">What they offer to pay{offer.period && ` for ${PAID_FOR[offer.period]}`}, before tax</p><p className="text-4xl leading-[1.1] font-bold tracking-[-.03em] wrap-break-word text-ink sm:text-document">{amount(offer.salary, offer.currency)}</p></div>
      <Pairs items={[["Start", offer.startDate && fullDay(offer.startDate, "UTC")], ["Contract", offer.contract && CONTRACT_WORDS[offer.contract]], ["Trial time", offer.contract && trialText(offer.trialMonths)], ["In the job ad", job && jobPay(job)], ["Work", job && jobWord(job.locationType)], ["Type", job && jobWord(job.type)], ["Sent", dayMonth(offer.sentAt)]]} />
      {offer.terms && <div className="space-y-1"><p className="text-sm font-bold text-ink">Terms</p><p className="text-field leading-relaxed whitespace-pre-wrap text-ink-soft">{offer.terms}</p></div>}
      {offer.letter && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-3.5"><div className="flex min-w-0 items-center gap-3"><FileText aria-hidden="true" strokeWidth={1.8} className="size-6 shrink-0 text-brand" /><div className="min-w-0"><p className="text-sm font-bold wrap-anywhere text-ink">{offer.letter.name}</p>{offer.letter.size && <p className="text-note text-ink-soft">{Math.max(1, Math.round(offer.letter.size / 1000)).toLocaleString("en-US")} KB</p>}</div></div><SecureAssetLink reference={`asset:${offer.letter.assetId}`} className={buttonVariants({ variant: "outline" })}>Open</SecureAssetLink></div>}
      {offer.message && <div className="space-y-1 rounded-xl bg-gray-100 p-4.5"><p className="text-sm font-bold text-ink">From {sender}</p><p className="text-field leading-relaxed whitespace-pre-wrap text-ink-soft">{offer.message}</p></div>}
      <div className="flex flex-wrap gap-2.5">{open && <Button size="lg" loading={isLoading} onClick={() => void answer("accepted")}>{!isLoading && <Check />}Accept the offer</Button>}
        {!stopped && <Button size="lg" variant="outline" loading={opening} onClick={() => void message()}>Ask a question</Button>}{open && <Button size="lg" variant="danger" disabled={isLoading} onClick={() => void answer("declined")}>Decline</Button>}</div>
    </Panel>} side={<>
      <Panel as="div"><StageLine at={at} stopped={stopped} /></Panel>{open && <BeforeYouAnswer application={row} currency={offer.currency} />}
      {open && <Notice>Accepting tells {sender.split(" ")[0]} at once. The other applications stay open until you take them back.</Notice>}
    </>} />
  </div>;
}
