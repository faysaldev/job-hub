"use client";
import { Notice } from "@/src/components/ui/notice";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { useGetCompanyQuery, useUpdateCompanyMutation } from "@/src/redux/features/company/companyApi";
import { useGetTeamQuery, type CompanyWorkspace } from "@/src/redux/features/hiring/hiringApi";
export default function CareersSettings() {
  const {data, isLoading, isError, refetch} = useGetCompanyQuery();
  const [update,{isLoading:saving}] = useUpdateCompanyMutation();
  const { data: teamInfo } = useGetTeamQuery();
  const canEdit = ["owner", "admin"].includes(teamInfo?.data.workspace?.teamRole || "");
  const company = data?.data as (CompanyWorkspace|undefined);
  const [values,setValues] = useState({careersSlug:"",careersHeadline:"",careersDescription:"",careersEnabled:true});
  useEffect(()=>{ if(company) setValues({careersSlug:company.careersSlug||"",careersHeadline:company.careersHeadline||"",careersDescription:company.careersDescription||"",careersEnabled:company.careersEnabled!==false}); },[company]);
  return <RecruiterLayout><div className="max-w-3xl space-y-6 pb-12"><PageHeader kicker="Your company" title="Careers page">A public page with all your open jobs, at its own address.</PageHeader>
    {isLoading && <div className="h-40 jh-skeleton rounded-2xl" aria-label="Loading careers settings" />}
    {isError && <Notice tone="error">Company profile unavailable. <Link href="/recruiter/company" className="underline">Create it first</Link> or <button className="underline" onClick={()=>refetch()}>retry</button>.</Notice>}
    {!!company && !canEdit && <p className="rounded-2xl border border-line bg-white shadow-sm p-5 text-sm text-ink-soft">Only your company owner or an admin can edit careers branding. {company.careersSlug && <Link href={`/careers/${company.careersSlug}`} className="font-semibold text-brand-700 underline">View the public page</Link>}</p>}
    {!!company && canEdit && <form onSubmit={async e=>{e.preventDefault();try{await update(values).unwrap();toast.success("Careers page updated");}catch(error:any){toast.error(error?.data?.message||"Could not save careers page");}}}
      className="space-y-5 rounded-2xl border border-line bg-white shadow-sm p-6">
      <label className="block text-sm font-semibold text-ink">Address<Input className="mt-1.5" required minLength={3} maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={values.careersSlug} onChange={e=>setValues({...values,careersSlug:e.target.value.toLowerCase()})}/>
        <span className="mt-2 block text-xs font-normal text-ink-soft">Small letters, numbers and hyphens. If you change it, the old link stops working.</span></label>
      <label className="block text-sm font-semibold text-ink">Page headline<Input className="mt-1.5" maxLength={140} value={values.careersHeadline} onChange={e=>setValues({...values,careersHeadline:e.target.value})} placeholder="Join our team" /></label>
      <label className="block text-sm font-semibold text-ink">Introduction<Textarea className="mt-1.5 min-h-32" maxLength={3000} value={values.careersDescription} onChange={e=>setValues({...values,careersDescription:e.target.value})} placeholder="What makes your team and work meaningful?" /></label>
      <label className="flex items-center gap-3 text-sm text-ink"><input type="checkbox" checked={values.careersEnabled} onChange={e=>setValues({...values,careersEnabled:e.target.checked})}/> Show this page to everyone</label>
      <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5"><Button disabled={saving}>Save careers page</Button>
        {values.careersSlug && <Link className="text-sm font-semibold text-brand underline" href={`/careers/${values.careersSlug}`} target="_blank" rel="noopener noreferrer">View public page</Link>}</div>
    </form>}
  </div></RecruiterLayout>;
}
