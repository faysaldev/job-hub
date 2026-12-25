"use client";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useGetSavedSearchesQuery, useCreateSavedSearchMutation, useUpdateSavedSearchMutation,
  useDeleteSavedSearchMutation } from "@/src/redux/features/savedJobs/savedJobsApi";
import { Search, Bell } from "lucide-react";
import WorkspaceShell from "@/src/components/layout/WorkspaceShell";
import { confirmAction } from "@/src/lib/confirm";
export default function CandidateAlerts() {
  const [name,setName] = useState(""); const [q,setQ] = useState(""); const [location,setLocation] = useState("");
  const [frequency,setFrequency] = useState<"daily"|"weekly">("daily");
  const {data,isLoading,isError,refetch} = useGetSavedSearchesQuery();
  const [create,{isLoading:creating}] = useCreateSavedSearchMutation();
  const [update] = useUpdateSavedSearchMutation(); const [remove] = useDeleteSavedSearchMutation();
  return <WorkspaceShell role="seeker"><div className="max-w-4xl space-y-6"><PageHeader kicker="Your job search" title="Search alerts">Save a search and hear about new jobs that match it.</PageHeader>
    <form className="rounded-2xl border border-line bg-white shadow-sm p-6" onSubmit={async e=>{e.preventDefault();try{await create({name,filters:{q,location},alertsEnabled:true,frequency}).unwrap();toast.success("Search and alerts saved");setName("");setQ("");setLocation("");}catch(error:any){toast.error(error?.data?.message||"Unable to save search");}}}>
      <h2 className="mb-4 flex items-center gap-2 font-semibold text-ink"><Search size={18}/> Save a search</h2>
      <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm">Search name<Input className="mt-1" required maxLength={80} placeholder="Frontend jobs in Dhaka" value={name} onChange={e=>setName(e.target.value)} /></label>
        <label className="text-sm">Job keywords<Input className="mt-1" maxLength={100} placeholder="React developer" value={q} onChange={e=>setQ(e.target.value)} /></label>
        <label className="text-sm">Location<Input className="mt-1" maxLength={100} placeholder="Dhaka or remote" value={location} onChange={e=>setLocation(e.target.value)} /></label>
        <label className="text-sm">How often<NativeSelect className="mt-1" value={frequency} onChange={e=>setFrequency(e.target.value as "daily"|"weekly")}><option value="daily">Daily</option><option value="weekly">Weekly</option></NativeSelect></label></div>
      <Button className="mt-5" disabled={creating}>Save and enable alerts</Button>
    </form>
    <section className="rounded-2xl border border-line bg-white shadow-sm p-6"><h2 className="mb-4 flex items-center gap-2 font-semibold text-ink"><Bell size={18}/> Saved searches</h2>
      {isLoading && <div className="h-24 jh-skeleton rounded-2xl" aria-label="Loading searches"/>}
      {isError && <p role="alert" className="text-sm text-red-700">Cannot load searches. <button onClick={()=>refetch()} className="underline">Retry</button></p>}
      <div className="divide-y divide-line">{data?.data.map(search=><div key={search._id} className="flex flex-wrap items-center justify-between gap-3 py-4">
        <div><p className="font-semibold text-ink">{search.name}</p><p className="mt-1 text-xs text-ink-soft">{search.filters.q||"Any keyword"} · {search.filters.location||"Any location"} · {search.frequency}</p></div>
        <div className="flex items-center gap-3"><label className="flex items-center gap-2 text-xs text-ink-soft"><input type="checkbox" checked={search.alertsEnabled}
          onChange={async e=>{try{await update({id:search._id,body:{alertsEnabled:e.target.checked}}).unwrap();}catch{toast.error("Could not update alerts");}}}/> Alerts</label>
          <Link className="text-sm font-medium text-brand-700 underline" href={`/job?q=${encodeURIComponent(search.filters.q||"")}&location=${encodeURIComponent(search.filters.location||"")}`}>Search jobs</Link>
          <button className="text-sm text-red-700 underline" onClick={async()=>{if(!await confirmAction({ title: `Remove "${search.name}"?`, description: "You will no longer get alerts for this search.", confirmLabel: "Remove", danger: true }))return;try{await remove(search._id).unwrap();toast.success("Search removed");}catch{toast.error("Could not remove search");}}}>Remove</button>
        </div></div>)}</div>
      {!isLoading && !data?.data.length && <p className="py-6 text-center text-sm text-ink-soft">No searches saved yet.</p>}
    </section>
  </div></WorkspaceShell>;
}
