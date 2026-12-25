"use client";
import { Notice } from "@/src/components/ui/notice";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { ui, PageHeader } from "@/src/components/layout/workspaceUi";
import { useState } from "react";
import { toast } from "sonner";
import Link from "next/link";
import { useGetTeamQuery, useInviteTeamMemberMutation, useManageTeamMemberMutation,
  useRequestCompanyVerificationMutation, type TeamRole } from "@/src/redux/features/hiring/hiringApi";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { UserPlus, ShieldCheck, Users, Building2 } from "lucide-react";
import { confirmAction } from "@/src/lib/confirm";

const button = ui.primary;
export default function TeamWorkspace() {
  const { data, isLoading, isError, refetch } = useGetTeamQuery();
  const [invite, { isLoading: inviting }] = useInviteTeamMemberMutation();
  const [manage, { isLoading: managing }] = useManageTeamMemberMutation();
  const [verify, { isLoading: requesting }] = useRequestCompanyVerificationMutation();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Exclude<TeamRole,"owner">>("recruiter");
  const current = data?.data.workspace;
  const seats = current?.capacity;
  const seatsFull = !!seats && seats.teamSeats >= seats.limit;
  const isResend = !!current?.members.some(member => member.email === email.trim().toLowerCase() &&
    member.status === "invited" && (!member.expiresAt || new Date(member.expiresAt) > new Date()));
  const handleInvite = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try { await invite({ email: email.trim(), role }).unwrap(); setEmail(""); toast.success("Invitation queued. They can accept after receiving the email and verifying a recruiter account."); }
    catch (error: any) { toast.error(error?.data?.message || "Unable to invite teammate"); }
  };
  const change = async (id: string, action: "accept" | "remove" | "role", nextRole?: Exclude<TeamRole,"owner">) => {
    try { await manage({ id, action, ...(nextRole ? { role: nextRole } : {}) }).unwrap(); toast.success("Team updated"); }
    catch (error: any) { toast.error(error?.data?.message || "Unable to update membership"); }
  };
  return <RecruiterLayout><div className="space-y-6 pb-12">
    <PageHeader kicker="Your company" title="Team access">Hire together. Everyone only sees what their role needs.</PageHeader>
    {isLoading && <div className="h-52 jh-skeleton rounded-2xl" aria-label="Loading team" />}
    {isError && <Notice tone="error">Could not load your team. <button className="underline" onClick={() => refetch()}>Retry</button></Notice>}
    {!!data?.data.invitations.length && <section className="rounded-2xl border border-line bg-white shadow-sm p-5">
      <h2 className="mb-3 text-lg font-semibold text-ink">Your invitations</h2>
      <div className="space-y-3">{data.data.invitations.map(member => <div key={member._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-canvas p-3">
        <span className="text-sm text-ink">{typeof member.companyId === "object" ? member.companyId.companyName : "Company"} · {member.role}</span>
        <button disabled={managing} className={button} onClick={() => change(member._id, "accept")}>Accept invitation</button>
      </div>)}</div>
    </section>}
    {!current && !isLoading && !isError && <div className="rounded-xl border border-dashed border-line-strong bg-white p-8 text-center">
      <Building2 className="mx-auto mb-3 text-ink-soft" /><h2 className="font-semibold">No company membership yet</h2>
      <p className="my-3 text-sm text-ink-soft">Create a company profile or accept an invitation to join a hiring team.</p>
      <Link href="/recruiter/company" className="text-sm font-semibold text-brand underline">Set up company</Link>
    </div>}
    {current && <>
      <div className="grid gap-4 md:grid-cols-3"><div className="rounded-2xl border border-line bg-white shadow-sm p-5 md:col-span-2">
        <div className="flex items-center gap-2"><Users size={19} className="text-ink" /><h2 className="font-semibold text-ink">{current.company.companyName || "Company team"}</h2></div>
        <p className="mt-1 text-sm text-ink-soft">Your access: <strong className="capitalize">{current.teamRole}</strong> · {current.members.length + 1} in the team, with the owner</p>
        <p className="mt-3 text-xs text-ink-soft">Owners and admins manage company settings; recruiters manage jobs and applicants; interviewers only access assigned interviews.</p>
      </div><div className="rounded-2xl border border-line bg-white shadow-sm p-5">
        <div className="flex items-center gap-2"><ShieldCheck size={19} className="text-ink" /><h2 className="font-semibold text-ink">Employer verification</h2></div>
        <p className="mt-2 text-sm capitalize text-ink-soft">Status: {current.company.verification?.status || "unverified"}</p>
        {(["owner","admin"].includes(current.teamRole) && current.company.verification?.status !== "verified") &&
          <button className={`${button} mt-3`} disabled={requesting || current.company.verification?.status === "pending"} onClick={async () => {
            try { await verify().unwrap(); toast.success("Verification request submitted for administrative review"); }
            catch (error: any) { toast.error(error?.data?.message || "Complete company details before requesting verification"); }
          }}>Request review</button>}
      </div></div>
      {(["owner", "admin"].includes(current.teamRole)) && seats && <div role="status" className={`rounded-xl border p-4 text-sm ${seatsFull ? "border-amber-200 bg-amber-50 text-amber-900" : "border-line bg-white text-ink"}`}>
        <p className="font-semibold">Team capacity: {seats.teamSeats} / {seats.limit} places used, with the owner and open invitations</p>
        {seatsFull && <p className="mt-2">Your current plan has no available seats. <Link href="/recruiter/billing" className="font-semibold underline">Compare plans with more team seats</Link> or remove an outstanding invitation.</p>}
      </div>}
      {["owner", "admin"].includes(current.teamRole) && <form onSubmit={handleInvite} className="rounded-2xl border border-line bg-white shadow-sm p-5">
        <h2 className="mb-4 flex items-center gap-2 font-semibold text-ink"><UserPlus size={19} /> Invite a teammate</h2>
        <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto]"><label className="text-sm font-medium">Email address<Input className="mt-1" required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="recruiter@company.com" /></label>
          <label className="text-sm font-medium">Company role<NativeSelect className="mt-1" value={role} onChange={e => setRole(e.target.value as Exclude<TeamRole,"owner">)}>
            <option value="recruiter">Recruiter</option><option value="interviewer">Interviewer</option>{current.teamRole === "owner" && <option value="admin">Admin</option>}
          </NativeSelect></label><button disabled={inviting || (seatsFull && !isResend)} className={`${button} self-end`}>{inviting ? "Sending…" : isResend ? "Resend invite" : "Send invite"}</button></div>
      </form>}
      <section className="overflow-x-auto rounded-2xl border border-line bg-white shadow-sm"><h2 className="p-5 text-lg font-semibold text-ink">Members and outstanding invitations</h2>
        <table className="w-full min-w-[580px] text-left text-sm"><thead className="bg-canvas text-xs text-ink-soft"><tr><th className="px-5 py-3">Email</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">Access</th><th className="px-5 py-3 text-right">Action</th></tr></thead>
          <tbody>{current.members.map(member => <tr key={member._id} className="border-t border-line"><td className="px-5 py-4">{member.email}</td>
            <td className="px-5 py-4 capitalize">{member.role}</td><td className="px-5 py-4 capitalize">{member.status === "invited" && member.expiresAt && new Date(member.expiresAt) <= new Date() ? "Expired" : member.status}</td>
            <td className="px-5 py-4 text-right">{["owner","admin"].includes(current.teamRole) && (current.teamRole === "owner" || member.role !== "admin") &&
              <div className="flex justify-end gap-2"><NativeSelect aria-label={`Role for ${member.email}`} value={member.role} disabled={managing}
                onChange={event => change(member._id,"role",event.target.value as Exclude<TeamRole,"owner">)}>
                <option value="recruiter">Recruiter</option><option value="interviewer">Interviewer</option>{current.teamRole === "owner" && <option value="admin">Admin</option>}</NativeSelect>
                <Button variant="outline" disabled={managing} onClick={async () => { if (await confirmAction({ title: `Remove ${member.email} from the team?`, description: "They lose access to your company workspace straight away.", confirmLabel: "Remove", danger: true })) void change(member._id,"remove"); }}>Remove</Button></div>}</td></tr>)}</tbody></table>
        {!current.members.length && <p className="px-5 py-7 text-sm text-ink-soft">No teammates yet. Invite your first collaborator above.</p>}
      </section>
    </>}
  </div></RecruiterLayout>;
}
