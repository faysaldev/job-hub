"use client";
import Link from "next/link";
import { Lock, MapPin } from "lucide-react";
import { toast } from "sonner";
import Avatar from "@/src/components/common/Avatar";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import CompanyPicker, { type PickedCompany } from "@/src/components/common/CompanyPicker";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { ErrorState } from "@/src/components/feedback/StateViews";
import WorkspaceShell from "@/src/components/layout/WorkspaceShell";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Facts, Panel, Tags, Who } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { RadioCards } from "@/src/components/ui/radio-cards";
import { Toggle } from "@/src/components/ui/toggle";
import { useAuth } from "@/src/hooks/useAuth";
import { useSeekerProfile, type Privacy } from "@/src/hooks/useSeekerProfile";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { sameCompany } from "@/src/lib/sameCompany";

const MAX_HIDDEN = 50;
export default function CandidatePrivacy() { return <WorkspaceShell role="seeker"><Settings /></WorkspaceShell>; }
function Settings() {
  const { user } = useAuth(), { profile, loading, fetching, failed, saving, retry, save } = useSeekerProfile();
  if (loading) return <TableLoading rows={6} />;
  if (failed) return <ErrorState title="Your privacy settings could not be loaded" description="Check your connection and try again." onRetry={retry} />;
  const saved = profile?.privacy, hidden = saved?.hiddenFrom || [], isPublic = saved?.profileVisibility === "public", busy = saving || fetching;
  const change = async (next: Partial<Omit<Privacy, "hiddenFrom">> & { hiddenFrom?: string[] }, done: string) => {
    const now = { profileVisibility: saved?.profileVisibility || "private", searchable: !!saved?.searchable, allowContact: !!saved?.allowContact, openToOffers: !!saved?.openToOffers, hiddenFrom: hidden.map((company) => company._id), ...next };
    // Someone who is not public cannot be in the search either.
    try { await save({ privacy: { ...now, searchable: now.searchable && now.profileVisibility === "public" } }); toast.success(done); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "This was not saved. Please try again.")); }
  };
  const jobs = profile?.workExperiences || [], worksAt = jobs.filter((job) => job.durationTo === "Present").map((job) => job.companyName), workedAt = jobs.map((job) => job.companyName);
  const noteFor = (company: PickedCompany) => worksAt.some((name) => sameCompany(name, company.companyName)) ? "You work here now" : workedAt.some((name) => sameCompany(name, company.companyName)) ? "You worked here" : company.companyLocation;
  const hide = (company: PickedCompany) => hidden.length >= MAX_HIDDEN ? toast.error(`You can add up to ${MAX_HIDDEN} companies`) : void change({ hiddenFrom: [...hidden.map((row) => row._id), company._id] }, `${company.companyName || "The company"} does not see you any more`);
  return <div className="flex flex-col gap-6"><PageHeader title="Privacy">Decide who can find you. Your resume stays private until you apply with it.</PageHeader>
    <Columns className="lg:grid-cols-[minmax(0,1fr)_300px]" main={<>
      <Panel title="Who can find you"><RadioCards legend="Visibility" hideLegend name="visibility" disabled={busy} value={isPublic ? "public" : "private"} onChange={(value) => void change({ profileVisibility: value as Privacy["profileVisibility"] }, value === "public" ? "Your profile is public" : "Your profile is private")}
        options={[{ value: "private", label: "Only employers I apply to", note: "Your profile is not in any search." }, { value: "public", label: "Everyone", note: "Your profile is on the candidates page, without email, phone or resume." }]} /></Panel>
      <Panel as="div" className="gap-5">
        <Toggle label="Show me in recruiter search" note="Needs a public profile" checked={isPublic && !!saved?.searchable} disabled={busy || !isPublic} onChange={(on) => void change({ searchable: on }, on ? "Recruiters can find you" : "You are not in the search any more")} />
        <Toggle label="Let recruiters write to me" note="They do not see your email or phone" checked={!!saved?.allowContact} disabled={busy} onChange={(on) => void change({ allowContact: on }, on ? "Recruiters can write to you" : "Recruiters cannot write to you first")} />
        <Toggle label="Let employers send me offers to talk" note="Works with a private profile too. They see skills and wishes, not your name" checked={!!saved?.openToOffers} disabled={busy} onChange={(on) => void change({ openToOffers: on }, on ? "Employers can send you offers" : "Employers cannot send you offers")} /></Panel>
      <Panel title="Hidden from"><p className="text-sm leading-relaxed text-ink-soft">These companies never see you.{hidden.length > 0 && " Your page opens only for people who are signed in. If you apply to one of them, that company sees your profile again."}</p>
        {hidden.length > 0 && <ul className="flex flex-col gap-3.5">{hidden.map((company) => <li key={company._id} className="flex items-center justify-between gap-3"><Who picture={<CompanyLogo name={company.companyName || "Company"} src={company.companyLogo} className="size-11" />} name={company.companyName || "Company"} note={noteFor(company)} />
          <Button variant="outline" disabled={busy} aria-label={`Remove ${company.companyName || "this company"}`} onClick={() => void change({ hiddenFrom: hidden.filter((row) => row._id !== company._id).map((row) => row._id) }, `${company.companyName || "The company"} can see you again`)}>Remove</Button></li>)}</ul>}
        <CompanyPicker id="hide-company" label="Add a company" skip={hidden.map((row) => row._id)} disabled={busy} onPick={hide} /></Panel>
    </>} side={<Panel title="How you look right now"><div className="flex items-center gap-3"><Avatar name={user?.name} src={user?.image || undefined} className="size-14" /><div className="min-w-0"><p className="text-base font-bold wrap-break-word text-ink">{user?.name}</p><p className="text-note text-ink-soft">{profile?.designation || "No headline yet"}</p></div></div>
      <Tags items={profile?.skills} max={5} /><Facts items={[[MapPin, profile?.userLocation]]} /><p className="flex items-start gap-2 text-note text-ink-soft"><Lock aria-hidden="true" className="size-4.25 shrink-0" />{isPublic ? "Email, phone and resume are hidden" : "Nobody can open your page. Only employers you apply to see your profile."}</p>
      {profile?._id && <Button asChild variant="outline" className="w-full"><Link href={`/candidates/${profile._id}`}>See the whole page</Link></Button>}</Panel>} /></div>;
}
