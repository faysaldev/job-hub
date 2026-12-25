"use client";
import { Notice } from "@/src/components/ui/notice";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Button } from "@/src/components/ui/button";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import WorkspaceShell from "@/src/components/layout/WorkspaceShell";
import { useCreateSeekerProfileMutation, useGetSeekerProfileQuery, useUpdateSeekerProfileMutation } from "@/src/redux/features/seeker/seekerApi";
import { Shield } from "lucide-react";

type Privacy = { profileVisibility: "private"|"public"; searchable: boolean; allowContact: boolean; openToOffers: boolean };
export default function CandidatePrivacy() {
  const {data, isLoading, isError, error, refetch} = useGetSeekerProfileQuery();
  const [update,{isLoading:saving}] = useUpdateSeekerProfileMutation();
  const [create] = useCreateSeekerProfileMutation();
  const profile = (data as unknown as {data?: {privacy?: Partial<Privacy>}})?.data;
  const [privacy,setPrivacy] = useState<Privacy>({profileVisibility:"private",searchable:false,allowContact:false,openToOffers:false});
  useEffect(()=>{if(profile?.privacy) setPrivacy({profileVisibility:profile.privacy.profileVisibility||"private",searchable:!!profile.privacy.searchable,allowContact:!!profile.privacy.allowContact,openToOffers:!!profile.privacy.openToOffers});},[profile]);
  const notFound = (error as {status?:number})?.status===404;
  const save = async (e:React.FormEvent)=>{e.preventDefault();try {
    if (notFound) await create({privacy} as any).unwrap(); else await update({privacy} as any).unwrap();
    toast.success("Your privacy preferences are saved");
  }catch(err:any){toast.error(err?.data?.message||"Could not save privacy preferences");}};
  return <WorkspaceShell role="seeker"><div className="max-w-3xl space-y-6 pb-12"><PageHeader kicker="Your account" title="Privacy settings">Decide who can find you. Your resume stays private unless you send it with an application.</PageHeader>
    {isLoading && <div className="h-28 jh-skeleton rounded-2xl" aria-label="Loading privacy"/>}
    {isError && !notFound && <Notice tone="error">Unable to load your profile. <button className="underline" onClick={()=>refetch()}>Retry</button></Notice>}
    {(!isLoading && (!isError || notFound)) && <form className="space-y-6 rounded-2xl border border-line bg-white shadow-sm p-6" onSubmit={save}>
      <div className="flex items-start gap-3"><Shield size={22} className="mt-1 shrink-0 text-ink"/><div><h2 className="font-semibold text-ink">Profile visibility</h2>
        <p className="mt-1 text-sm text-ink-soft">Private profiles do not appear in recruiter search results or public candidate pages.</p></div></div>
      <fieldset className="space-y-3"><legend className="sr-only">Profile visibility</legend>
        {(["private","public"] as const).map(value=><label key={value} className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-4 text-sm">
          <input type="radio" name="visibility" className="mt-1" checked={privacy.profileVisibility===value} onChange={()=>setPrivacy({...privacy,profileVisibility:value,searchable:value==="public"?privacy.searchable:false})}/>
          <span><strong className="block capitalize text-ink">{value}</strong><span className="text-ink-soft">{value==="private"?"Only you and recruiters reviewing applications you submitted can see relevant application details.":"Your professional profile may be visible publicly, without email, phone or resume."}</span></span>
        </label>)}</fieldset>
      <label className="flex items-center justify-between gap-4 border-t border-line pt-5 text-sm"><span><strong className="block text-ink">Appear in recruiter talent search</strong><span className="text-ink-soft">Requires public profile visibility.</span></span>
        <input type="checkbox" className="h-5 w-5 shrink-0" disabled={privacy.profileVisibility!=="public"} checked={privacy.searchable && privacy.profileVisibility==="public"} onChange={e=>setPrivacy({...privacy,searchable:e.target.checked})}/></label>
      <label className="flex items-center justify-between gap-4 border-t border-line pt-5 text-sm"><span><strong className="block text-ink">Allow recruiter contact requests</strong><span className="text-ink-soft">Does not expose your personal email or phone number.</span></span>
        <input type="checkbox" className="h-5 w-5 shrink-0" checked={privacy.allowContact} onChange={e=>setPrivacy({...privacy,allowContact:e.target.checked})}/></label>
      <label className="flex items-center justify-between gap-4 border-t border-line pt-5 text-sm"><span><strong className="block text-ink">Let employers send me offers to talk</strong><span className="text-ink-soft">Works with a private profile too. Employers see your headline, skills, level, location, availability, badges and expected pay, but not your name, photo or past employers. Companies you worked for or blocked cannot see you. If your profile is public, someone could still recognise you by the same skills.</span></span>
        <input type="checkbox" className="h-5 w-5 shrink-0" checked={privacy.openToOffers} onChange={e=>setPrivacy({...privacy,openToOffers:e.target.checked})}/></label>
      <Button disabled={saving}>Save privacy preferences</Button>
    </form>}
  </div></WorkspaceShell>;
}
