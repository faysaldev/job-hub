"use client";
import { counted } from "@/src/lib/stages";
import Link from "next/link";
import { BadgeCheck, CalendarCheck, ExternalLink, Eye, FileText, Mail, MapPin, Pencil, Plus } from "lucide-react";
import { useOpenAsset } from "@/src/components/assets/SecureAssetLink";
import Avatar from "@/src/components/common/Avatar";
import Timeline from "@/src/components/common/Timeline";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Facts, Pairs, Panel, Rows, Tags, textLink } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/hooks/useAuth";
import { useSeekerProfile } from "@/src/hooks/useSeekerProfile";
import { webAddress } from "@/src/lib/profileRules";
import { canStart, LEVEL_WORDS, PLACE_WORDS, workDate } from "@/src/lib/profileWords";
import { formatEduYear } from "@/src/utils/helper";

const EDIT = "/job-seeker/profile/edit";
const Empty = ({ children, add }: { children: string; add: string }) => <p className="text-field text-ink-soft">{children} <Link href={EDIT} className={textLink}>{add}</Link></p>;

export default function ProfileView() {
  const { user } = useAuth(), { profile, loading, failed, retry } = useSeekerProfile(), { openAsset } = useOpenAsset();
  if (loading) return <TableLoading rows={6} />;
  if (failed) return <ErrorState title="Your profile could not be loaded" description="Check your connection and try again." onRetry={retry} />;
  const strength = Number(profile?.profileStrength) || 0, site = webAddress(profile?.portfolio), jobs = profile?.workExperiences || [], projects = profile?.recentProjects || [], schools = profile?.educations || [], resume = profile?.resume?.resumeLink;
  const added = (value?: string) => value ? "Added" : "Not added";
  return <div className="flex flex-col gap-6">
    <PageHeader title="My profile" action={<div className="flex flex-wrap gap-2.5">{profile?._id && <Button asChild variant="outline"><Link href={`/candidates/${profile._id}`}><Eye />See it as an employer</Link></Button>}<Button asChild><Link href={EDIT}><Pencil />Edit profile</Link></Button></div>}>This is what employers see when you apply.</PageHeader>
    <Panel as="div" className="p-5 sm:p-7"><div className="flex flex-wrap items-center gap-6"><Avatar name={user?.name} src={user?.image || undefined} className="size-25 text-3xl" />
      <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-1.5 max-sm:basis-full"><h2 className="text-form leading-[1.3] font-bold tracking-[-.015em] wrap-break-word text-ink">{user?.name}</h2><p className="text-base text-ink-soft">{profile?.designation || <Link href={EDIT} className={textLink}>Add a headline</Link>}</p>
        <Facts items={[[MapPin, profile?.userLocation], [Mail, user?.email], [CalendarCheck, canStart(profile?.availability)]]} /></div>
      <div className="flex flex-[0_1_220px] flex-col gap-2 max-sm:basis-full"><p className="flex items-center justify-between gap-3"><span className="text-note text-ink-soft">Complete</span><strong className="text-field text-ink tabular-nums">{strength}%</strong></p><progress value={strength} max={100} aria-label="Profile completed" className="jh-progress" /></div></div></Panel>
    <Columns className="lg:grid-cols-[minmax(0,1fr)_300px]" main={<>
      <Panel title="About me">{profile?.aboutMe ? <p className="text-base leading-relaxed wrap-break-word whitespace-pre-line text-ink">{profile.aboutMe}</p> : <Empty add="Write a few lines">Nothing written yet.</Empty>}</Panel>
      <Panel title="Work experience">{jobs.length ? <Timeline items={jobs.map((job) => ({ title: [job.position, job.companyName].filter(Boolean).join(", "), when: `${workDate(job.durationFrom)} to ${workDate(job.durationTo)}`, text: job.responsibilities?.some(Boolean) && <span className="whitespace-pre-line">{job.responsibilities.filter(Boolean).join("\n")}</span> }))} />
        : <Empty add="Add a job">No work experience yet.</Empty>}</Panel>
      <Panel title="Projects">{projects.length > 0 && <Rows className="*:first:pt-1 *:last:pb-0">{projects.map((project, index) => { const link = webAddress(project.live_url); return <li key={project._id || index} className="space-y-1"><div className="flex flex-wrap items-center justify-between gap-x-4"><h3 className="text-field font-bold wrap-break-word text-ink">{project.project_name}</h3>
          {link && <a href={link} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-8 items-center gap-1.5 text-sm ${textLink}`}>Open project<ExternalLink aria-hidden="true" className="size-4" /></a>}</div><p className="text-field wrap-break-word whitespace-pre-line text-ink-soft">{project.description}</p></li>; })}</Rows>}
        {!projects.length && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line-strong p-5.5"><div className="space-y-0.5"><p className="text-field font-bold text-ink">Show something you made</p><p className="text-note text-ink-soft">Profiles with a project give employers more to ask about.</p></div><Button asChild variant="outline"><Link href={EDIT}><Plus />Add a project</Link></Button></div>}</Panel>
      <Panel title="Education">{schools.length ? <ul className="flex flex-col gap-3.5">{schools.map((school, index) => <li key={school._id || index} className="space-y-0.5"><h3 className="text-field font-bold wrap-break-word text-ink">{school.degree}</h3><p className="text-note text-ink-soft">{[school.school, formatEduYear(school.year)].filter(Boolean).join(", ")}</p></li>)}</ul> : <Empty add="Add a school">Nothing added yet.</Empty>}</Panel>
    </>} side={<>
      <Panel title="Skills">{profile?.skills?.length ? <Tags variant="brand" items={profile.skills} /> : <Empty add="Add your skills">Jobs are matched on your skills.</Empty>}</Panel>
      <Panel title="Badges">{profile?.badges?.length ? <ul className="flex flex-col gap-3.5">{profile.badges.map((badge) => <li key={badge.testId} className="flex items-center gap-3"><span className="grid size-11.5 shrink-0 place-items-center rounded-full bg-brand-100 text-brand"><BadgeCheck aria-hidden="true" className="size-6" strokeWidth={1.8} /></span><div className="min-w-0"><p className="text-field font-bold text-ink">{badge.skill}</p><p className="text-note text-ink-soft">Passed in {workDate(badge.earnedAt)}</p></div></li>)}</ul>
        : <p className="text-field text-ink-soft">None yet. <Link href="/job-seeker/tests" className={textLink}>Take a skill test</Link></p>}</Panel>
      <Panel title="Resume">{resume ? <button type="button" onClick={() => void openAsset(resume)} className="flex items-center gap-3 text-left"><FileText aria-hidden="true" strokeWidth={1.8} className="size-5.5 shrink-0 text-brand" /><span className="min-w-0"><span className="block truncate text-sm font-bold text-ink">{profile?.resume?.resumeName || "Your resume"}</span><span className="block text-note text-ink-soft">Private until you apply</span></span></button> : <Empty add="Add a resume">No file yet.</Empty>}</Panel>
      <Panel title="Work details"><Pairs items={[["Level", LEVEL_WORDS[profile?.experienceLevel || ""]], ["Experience", /^\d+$/.test(profile?.totalExperience || "") ? counted(Number(profile?.totalExperience), "year") : profile?.totalExperience], ["Wants", PLACE_WORDS[profile?.jobType || ""]], ["LinkedIn", added(profile?.socialProfiles?.linkedin)], ["GitHub", added(profile?.socialProfiles?.github)],
        ["X", profile?.socialProfiles?.twitter && "Added"], ["Website", site && <a href={site} target="_blank" rel="noopener noreferrer" className={textLink}>Open</a>]]} /></Panel>
    </>} /></div>;
}
