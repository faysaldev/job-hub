"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { BadgeCheck, UserRoundPlus } from "lucide-react";
import { toast } from "sonner";
import Avatar from "@/src/components/common/Avatar";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Panel, Rows, Who, textLink } from "@/src/components/public/blocks";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { pastDay, shortPast } from "@/src/lib/dates";
import { useGetTeamQuery, useInviteTeamMemberMutation, useManageTeamMemberMutation, useRequestCompanyVerificationMutation, type TeamMember, type TeamResponse, type TeamRole } from "@/src/redux/features/hiring/hiringApi";

type GivenRole = Exclude<TeamRole, "owner">;
const ROLE_NAMES: Record<TeamRole, string> = { owner: "Owner", admin: "Admin", recruiter: "Recruiter", interviewer: "Interviewer" };
const CAN_DO: Array<[TeamRole, string]> = [["owner", "Everything, also plans and payment"], ["admin", "The company, the team and all hiring"], ["recruiter", "Jobs, applicants and interviews"], ["interviewer", "Only the interviews they join"]];
/** Whoever worked in the last quarter of an hour is here "now". */
const lastHere = (at?: string) => !at ? "Not yet" : Date.now() - Date.parse(at) < 15 * 60_000 ? "Now" : shortPast(at).split(",")[0];
const roles = (mine: TeamRole) => (["recruiter", "interviewer", ...(mine === "owner" ? ["admin"] : [])] as GivenRole[]).map((role) => <option key={role} value={role}>{ROLE_NAMES[role]}</option>);

export default function TeamWorkspace() { return <RecruiterLayout><Team /></RecruiterLayout>; }
function Team() {
  const { data, isLoading, isError, refetch } = useGetTeamQuery(), [manage, { isLoading: managing }] = useManageTeamMemberMutation(), workspace = data?.data.workspace, canManage = !!workspace && ["owner", "admin"].includes(workspace.teamRole);
  const accept = async (id: string) => { try { await manage({ id, action: "accept" }).unwrap(); toast.success("Welcome to the team"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The invitation was not accepted")); } };
  return <div className="flex flex-col gap-6">
    <PageHeader title="Team access" action={canManage && <Button onClick={() => { const field = document.getElementById("invite-email"); field?.scrollIntoView({ block: "center" }); field?.focus(); }}><UserRoundPlus />Invite a teammate</Button>}>Everyone sees only what their role needs.</PageHeader>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="your team" />
    {!!data?.data.invitations.length && <Panel title="You are invited" className="border-brand-200 bg-brand-50"><Rows className="*:first:pt-1 *:last:pb-0">{data.data.invitations.map((row) => <li key={row._id} className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-field text-ink"><strong>{typeof row.companyId === "object" ? row.companyId.companyName : "A company"}</strong> wants you in the team as {ROLE_NAMES[row.role].toLowerCase()}.</p><Button disabled={managing} onClick={() => void accept(row._id)}>Accept invitation</Button></li>)}</Rows></Panel>}
    {data && !workspace && <EmptyState title="You are not in a team yet" description="Set up your company, or accept an invitation from one." actionLabel="Set up your company" actionHref="/recruiter/company" />}
    {workspace && <Columns className="lg:grid-cols-[minmax(0,1fr)_300px]" main={<><Members workspace={workspace} canManage={canManage} />{canManage && <Invite workspace={workspace} />}</>} side={<>
      <Panel title="What each role can do"><Rows className="*:py-3 *:first:pt-0 *:last:pb-0">{CAN_DO.map(([role, text]) => <li key={role}><p className="text-field font-bold text-ink">{ROLE_NAMES[role]}</p><p className="text-note text-ink-soft">{text}</p></li>)}</Rows></Panel>
      <CompanyCheck workspace={workspace} canManage={canManage} /></>} />}
  </div>;
}
type Workspace = NonNullable<TeamResponse["workspace"]>;
function Members({ workspace, canManage }: { workspace: Workspace; canManage: boolean }) {
  const { user } = useAuth(), [manage, { isLoading }] = useManageTeamMemberMutation(), { owner, members, teamRole } = workspace;
  const change = async (member: TeamMember, action: "remove" | "role", role?: GivenRole) => {
    const open = member.status === "invited", name = member.name || member.email;
    if (action === "remove" && !await confirmAction(open ? { title: `Take the invitation to ${name} back?`, description: "The link in the email stops working.", confirmLabel: "Take it back", danger: true } : { title: `Remove ${name} from the team?`, description: "They lose access to your company at once.", confirmLabel: "Remove", danger: true })) return;
    try { await manage({ id: member._id, action, ...(role ? { role } : {}) }).unwrap(); toast.success(action === "role" ? `${name} is now ${ROLE_NAMES[role!].toLowerCase()}` : open ? "Invitation taken back" : `${name} is no longer in the team`); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The team was not changed")); }
  };
  return <Table label="People in the team" className="min-w-160"><thead><tr><TableHead className="w-[42%]">Person</TableHead><TableHead className="w-[24%]">Role</TableHead><TableHead className="w-[18%]">Last here</TableHead><TableHead><span className="sr-only">Change</span></TableHead></tr></thead><tbody>
    <TableRow><TableCell><Who picture={<Avatar name={owner?.name} src={owner?.image} className="size-9.5" />} name={owner?.name || "Owner"} note={owner?.email} /></TableCell><TableCell><Badge variant="brand">Owner</Badge></TableCell><TableCell>{lastHere(workspace.company.userId === user?._id ? new Date().toISOString() : owner?.lastHere)}</TableCell><TableCell /></TableRow>
    {members.map((member) => { const open = member.status === "invited", over = open && !!member.expiresAt && Date.parse(member.expiresAt) <= Date.now(), name = member.name || member.email, may = canManage && (teamRole === "owner" || member.role !== "admin"); return <TableRow key={member._id}>
      <TableCell><Who picture={<Avatar name={name} src={member.image} className="size-9.5" />} name={name} note={over ? "The invitation ran out" : open ? `Invited ${member.invitedAt ? pastDay(member.invitedAt) : ""}` : member.name ? member.email : undefined} /></TableCell>
      <TableCell>{may ? <NativeSelect className="min-w-34" aria-label={`Role of ${name}`} value={member.role} disabled={isLoading} onChange={(event) => void change(member, "role", event.target.value as GivenRole)}>{roles(teamRole)}</NativeSelect> : <Badge variant="secondary">{ROLE_NAMES[member.role]}</Badge>}</TableCell>
      <TableCell>{lastHere(member.userId === user?._id ? new Date().toISOString() : member.lastHere)}</TableCell><TableCell className="text-right">{may && <Button variant="outline" disabled={isLoading} onClick={() => void change(member, "remove")}>{open ? "Take back" : "Remove"}</Button>}</TableCell></TableRow>; })}</tbody></Table>;
}
function Invite({ workspace }: { workspace: Workspace }) {
  const [invite, { isLoading }] = useInviteTeamMemberMutation(), [email, setEmail] = useState(""), [role, setRole] = useState<GivenRole>("recruiter"), seats = workspace.capacity, seatsFull = seats.teamSeats >= seats.limit;
  const again = workspace.members.some((member) => member.email === email.trim().toLowerCase() && member.status === "invited" && (!member.expiresAt || Date.parse(member.expiresAt) > Date.now()));
  const send = async (event: FormEvent) => {
    event.preventDefault();
    try { await invite({ email: email.trim(), role }).unwrap(); setEmail(""); toast.success("Invitation sent. It works for 7 days."); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The invitation was not sent")); }
  };
  return <Panel title="Invite a teammate"><form onSubmit={send} className="flex flex-wrap items-end gap-3"><Field id="invite-email" label="Email" className="flex-[2_1_240px]"><Input id="invite-email" type="email" required placeholder="name@company.com" value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
    <Field id="invite-role" label="Role" className="flex-[1_1_160px]"><NativeSelect id="invite-role" value={role} onChange={(event) => setRole(event.target.value as GivenRole)}>{roles(workspace.teamRole)}</NativeSelect></Field><Button loading={isLoading} disabled={seatsFull && !again} className="h-11.5">{again ? "Send again" : "Send invite"}</Button></form>
    <p role="status" className="text-note text-ink-soft">{seats.teamSeats} of {seats.limit >= 100_000 ? "unlimited" : seats.limit} places are used, open invitations included.{seatsFull && <> <Link href="/recruiter/billing" className={textLink}>See plans with more places</Link></>}</p></Panel>;
}
function CompanyCheck({ workspace, canManage }: { workspace: Workspace; canManage: boolean }) {
  const [ask, { isLoading }] = useRequestCompanyVerificationMutation(), { companyName, verification } = workspace.company, status = verification?.status || "unverified", name = companyName || "your company";
  const request = async () => { try { await ask().unwrap(); toast.success("Sent. We tell you when we have looked at it."); } catch (error: unknown) { toast.error(apiErrorMessage(error, "Fill in your company profile first")); } };
  return <Panel title="Company check" action={status === "verified" ? <Badge variant="brand"><BadgeCheck />Verified</Badge> : <Badge variant={status === "rejected" ? "warning" : "secondary"}>{status === "pending" ? "We are checking" : status === "rejected" ? "Not confirmed" : "Not checked yet"}</Badge>}>
    <p className="text-sm leading-relaxed text-ink-soft">{status === "verified" ? `Our staff checked ${name}${verification?.reviewedAt ? ` in ${new Date(verification.reviewedAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}` : ""}.` : status === "pending" ? `Our staff look at ${name} now.` : status === "rejected" ? verification?.reason || "We could not confirm your company. Check the profile and ask again." : `People trust a checked company more. We look at the name and website of ${name}.`}</p>
    {canManage && ["unverified", "rejected"].includes(status) && <Button variant="outline" className="w-full" loading={isLoading} onClick={() => void request()}>Ask for a check</Button>}</Panel>;
}
