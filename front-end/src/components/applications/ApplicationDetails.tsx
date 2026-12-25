"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CalendarCheck, FileCheck, FileText, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { SecureAssetLink } from "@/src/components/assets/SecureAssetLink";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import StageLine from "@/src/components/common/StageLine";
import { DashboardLoading } from "@/src/components/dashboard/parts";
import { EmptyState, ErrorState } from "@/src/components/feedback/StateViews";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Pairs, Panel, Rows, Who } from "@/src/components/public/blocks";
import { Button, buttonVariants } from "@/src/components/ui/button";
import Highlight from "@/src/components/applications/HighlightButton";
import Timeline from "@/src/components/common/Timeline";
import { useApplication } from "@/src/hooks/useApplication";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { applicationStory, offerOpen, storyStep } from "@/src/lib/applicationStory";
import { waitingTime } from "@/src/lib/companyInsights";
import { confirmAction } from "@/src/lib/confirm";
import { clockTime, dayMonth, fullDay, shortPast } from "@/src/lib/dates";
import { jobPay, jobWord } from "@/src/lib/jobPresentation";
import { peopleText } from "@/src/lib/jobSearch";
import { counted } from "@/src/lib/stages";
import { useDeleteApplicationMutation } from "@/src/redux/features/applications/applicationsApi";

const size = (bytes: number) => bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`;
const list = (parts: string[]) => parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0];
const answerText = (value: string | number | boolean) => typeof value === "boolean" ? value ? "Yes" : "No" : String(value);

export default function ApplicationDetailsPage() { return <JobSeekerLayout><Details id={String(useParams().id)} /></JobSeekerLayout>; }
function Details({ id }: { id: string }) {
  const { application: row, invite, interviews, company, status, retry, message, opening } = useApplication(id);
  const [takeBack, { isLoading: leaving }] = useDeleteApplicationMutation(), router = useRouter();
  if (status === "missing") return <EmptyState title="Application not found" description="It may belong to another account." actionLabel="My applications" actionHref="/job-seeker/applications" />;
  if (status === "error") return <ErrorState title="This application could not be loaded" description="Check your connection and try again." onRetry={retry} />;
  if (!row) return <DashboardLoading />;
  const job = row.job_id, { at, stopped } = storyStep(row), answers = row.screeningAnswers || [], openInvite = invite?.status === "open" ? invite : undefined;
  const sent = `With ${list([row.resume_url && "your resume", row.cover_letter && "a letter", answers.length && counted(answers.length, "answer")].filter((part): part is string => !!part))}`;
  const story = applicationStory(row, { company, sent, invite: openInvite, interviews, dayTime: (value) => `${fullDay(value)} at ${clockTime(value)}` });
  const remove = async () => {
    if (!await confirmAction({ title: "Take this application back?", description: `${company} no longer sees it, and planned interviews are called off. You can apply again while the job is open.`, confirmLabel: "Take it back", danger: true })) return;
    try { await takeBack(row._id).unwrap(); toast.success("You took your application back"); router.push("/job-seeker/applications"); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The application was not taken back. Please try again.")); }
  };
  return <div className="flex flex-col gap-6">
    <PageHeader title={job?.title || "This job was removed"} action={<div className="flex flex-wrap gap-2.5">{!stopped && <Button variant="outline" loading={opening} onClick={() => void message()}>{!opening && <MessageSquare />}Message</Button>}
      {!stopped && (openInvite ? <Button asChild><Link href={`/job-seeker/interviews?choose=${row._id}`}><CalendarCheck />Choose a time</Link></Button>
        : row.status === "offer" && row.offer ? <Button asChild><Link href={`/job-seeker/applications/${row._id}/offer`}><FileCheck />{offerOpen(row.offer) ? "Read your offer" : "See the offer"}</Link></Button> : null)}</div>}>
      {[company, job && jobPay(job), job && jobWord(job.locationType).toLowerCase()].filter(Boolean).join(", ")}</PageHeader>
    <Panel as="div" className="p-5 sm:p-7"><StageLine at={at} stopped={stopped} /></Panel>
    <Columns main={<>
      {row.employer_message && <Panel title={`Message from ${company}`}><p className="text-field leading-relaxed whitespace-pre-wrap text-ink">{row.employer_message}</p></Panel>}
      <Panel title="What happened"><Timeline items={story.map(({ title, text, at: when }) => ({ title, text, when: shortPast(when) }))} />
        {row.usualReply && <p className="text-note text-ink-soft">{company} usually answers in {waitingTime(row.usualReply.medianHours)}.</p>}</Panel>
      <Panel title="What you sent"><Rows>
        {row.resume_url && <li className="flex items-center gap-3"><FileText aria-hidden="true" strokeWidth={1.8} className="size-5.5 shrink-0 text-brand" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-ink">{row.resumeName || "Your resume"}</p>{row.resumeSize && <p className="text-note text-ink-soft">{size(row.resumeSize)}</p>}</div>
          <SecureAssetLink reference={row.resume_url} className={buttonVariants({ variant: "outline" })}>Open</SecureAssetLink></li>}
        {row.cover_letter && <li className="flex flex-col gap-1"><h3 className="text-sm font-bold text-ink">Letter</h3><p className="text-field leading-relaxed whitespace-pre-wrap text-ink-soft">{row.cover_letter}</p></li>}
        {answers.length > 0 && <li className="flex flex-col gap-2"><h3 className="text-sm font-bold text-ink">Answers</h3><dl className="flex flex-col gap-2 text-field leading-relaxed">{answers.map((item) => <div key={item.questionId}><dt className="text-sm text-ink">{item.question}</dt><dd className="whitespace-pre-wrap text-ink-soft">{answerText(item.answer)}</dd></div>)}</dl></li>}
      </Rows></Panel>
    </>} side={<>
      {job && <Panel title="The job"><Who picture={<CompanyLogo name={company} src={job.company?.companyLogo} className="size-10.5" />} name={job.company ? <Link href={`/company/${job.company._id}`} className="hover:text-brand">{company}</Link> : company} note={peopleText(job.company?.companySize)} />
        <Pairs items={[["Pay", jobPay(job, false)], ["Workplace", jobWord(job.locationType)], ["Closes", job.applicationDeadline && dayMonth(job.applicationDeadline)]]} />
        <Button asChild variant="outline" className="w-full"><Link href={`/job/${job._id}`}>View job</Link></Button></Panel>}
      <Highlight application={row} />
      {!stopped && row.status !== "hired" && <Panel title="Changed your mind?"><p className="text-sm leading-relaxed text-ink-soft">You can take the application back until {company} decides.</p>
        <Button variant="danger" className="w-full" loading={leaving} onClick={() => void remove()}>Take it back</Button></Panel>}
    </>} />
  </div>;
}
