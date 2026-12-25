"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Link2 } from "lucide-react";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Panel, Rows, textLink } from "@/src/components/public/blocks";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { Notice } from "@/src/components/ui/notice";
import { Textarea } from "@/src/components/ui/textarea";
import { Toggle } from "@/src/components/ui/toggle";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { jobPay } from "@/src/lib/jobPresentation";
import { useUpdateCompanyMutation } from "@/src/redux/features/company/companyApi";
import { useGetTeamQuery, type CompanyWorkspace } from "@/src/redux/features/hiring/hiringApi";
import { useGetWorkspaceJobsQuery } from "@/src/redux/features/jobs/jobsApi";

const fromCompany = (company: CompanyWorkspace) => ({ careersSlug: company.careersSlug || "", careersHeadline: company.careersHeadline || "", careersDescription: company.careersDescription || "", careersEnabled: company.careersEnabled !== false });

export default function CareersSettings() { return <RecruiterLayout><Careers /></RecruiterLayout>; }
function Careers() {
  const { data, isLoading, isError, refetch } = useGetTeamQuery(), team = data?.data.workspace;
  if (!data) return <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your careers page" />;
  if (!team) return <EmptyState title="Your company comes first" description="The careers page shows your company and its open jobs." actionLabel="Set up your company" actionHref="/recruiter/company" />;
  return <Editor key={team.company._id} company={team.company} canEdit={["owner", "admin"].includes(team.teamRole)} />;
}
function Editor({ company, canEdit }: { company: CompanyWorkspace; canEdit: boolean }) {
  const [values, setValues] = useState(() => fromCompany(company)), [refused, setRefused] = useState<string>(), [update, { isLoading: saving }] = useUpdateCompanyMutation(), { data: jobs } = useGetWorkspaceJobsQuery({ status: "published", limit: 4 });
  const saved = fromCompany(company), changed = JSON.stringify(saved) !== JSON.stringify(values), name = company.companyName || "Your company", open = jobs?.data.jobs || [];
  const site = typeof window === "undefined" ? "" : window.location.host, field = (key: "careersSlug" | "careersHeadline" | "careersDescription") => ({ id: key, value: values[key], onChange: (event: { target: { value: string } }) => setValues({ ...values, [key]: key === "careersSlug" ? event.target.value.toLowerCase() : event.target.value }) });
  const save = async (event: FormEvent) => {
    event.preventDefault(); setRefused(undefined);
    try { await update(values).unwrap(); toast.success("Careers page saved"); }
    catch (error: unknown) { const message = apiFieldErrors(error).careersSlug || apiErrorMessage(error, "The careers page was not saved"); if (/address/i.test(message)) setRefused(message); toast.error(message); }
  };
  const copy = () => navigator.clipboard.writeText(`${window.location.origin}/careers/${saved.careersSlug}`).then(() => toast.success("Link copied"), () => toast.error("The link could not be copied"));
  return <form onSubmit={save} className="flex flex-col gap-6">
    <PageHeader title="Careers page" action={<>{saved.careersSlug && <Button type="button" variant="outline" onClick={() => void copy()}><Link2 />Copy link</Button>}{canEdit && <Button loading={saving} disabled={!changed}>Save page</Button>}</>}>One public page with all your open jobs.</PageHeader>
    {!canEdit && <Notice>Only the owner or an admin of your company can change this page.</Notice>}
    <div className="flex flex-wrap items-start gap-6"><fieldset disabled={!canEdit} className="min-w-0 flex-[1_1_360px]"><Panel title="Your page" className="gap-4.5">
      <Toggle label="Show this page to everyone" checked={values.careersEnabled} disabled={!canEdit} onChange={(careersEnabled) => setValues({ ...values, careersEnabled })} />
      <Field id="careersSlug" label="Address" error={refused} hint={<span className="wrap-anywhere">{site}/careers/{values.careersSlug || "your-company"}. If you change it, the old link stops working.</span>}><Input required minLength={3} maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Small letters, numbers and hyphens" {...field("careersSlug")} /></Field>
      <Field id="careersHeadline" label="Headline"><Input maxLength={140} placeholder={`Work with ${name}`} {...field("careersHeadline")} /></Field>
      <Field id="careersDescription" label="Introduction"><Textarea rows={5} maxLength={3000} placeholder="Who you are, and what a normal week looks like." {...field("careersDescription")} /></Field></Panel></fieldset>
      <Panel className="flex-[1_1_460px]" title="How it looks" action={saved.careersSlug && saved.careersEnabled && <Link href={`/careers/${saved.careersSlug}`} target="_blank" className={`text-sm ${textLink}`}>Open page</Link>}>
        <div className="overflow-hidden rounded-xl border border-line"><div className="flex flex-col gap-3.5 bg-brand p-7 text-white"><p className="flex items-center gap-2.5 text-field font-bold"><CompanyLogo name={name} src={company.companyLogo} className="size-8" />{name}</p><p className="text-group leading-tight font-bold tracking-[-.02em] text-balance wrap-break-word">{values.careersHeadline || `Work with ${name}`}</p>
          {values.careersDescription && <p className="line-clamp-5 text-sm leading-relaxed whitespace-pre-wrap">{values.careersDescription}</p>}</div>
          <div className="px-6 py-2">{open.length ? <Rows className="*:py-3.5">{open.slice(0, 3).map((job) => <li key={job._id} className="flex items-center justify-between gap-4"><div className="min-w-0"><p className="text-field font-bold wrap-break-word text-ink">{job.title}</p><p className="text-note text-ink-soft">{job.location}</p></div><p className="shrink-0 text-note text-ink">{jobPay(job, false)}</p></li>)}</Rows> : <p className="py-4 text-sm text-ink-soft">Your open jobs show up here by themselves.</p>}</div></div>
        {!values.careersEnabled && <p className="text-note text-ink-soft">Hidden now. Nobody can open this page.</p>}</Panel></div>
  </form>;
}
