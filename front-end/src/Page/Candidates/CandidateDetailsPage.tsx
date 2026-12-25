"use client";

import { formatEduYear } from "@/src/utils/helper";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { BadgeCheck, Bookmark, Briefcase, CalendarCheck, ExternalLink, Github, Globe, Linkedin, Lock, MapPin, MessageCircle, Twitter } from "lucide-react";
import Avatar from "@/src/components/common/Avatar";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { Columns, Facts, Pairs, Panel, Rows, Tags } from "@/src/components/public/blocks";
import DetailLoading from "@/src/components/public/DetailLoading";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { useGetSeekerByIdQuery, useGetCandidateEngagementQuery, useUpdateCandidateEngagementMutation } from "@/src/redux/features/seeker/seekerApi";
import { useCreateConversationMutation } from "@/src/redux/features/conversations/conversationsApi";
import { useAuth } from "@/src/hooks/useAuth";
import { toast } from "sonner";

const SOCIAL_CONFIG = [{ key: "github", icon: Github, label: "GitHub" }, { key: "linkedin", icon: Linkedin, label: "LinkedIn" }, { key: "twitter", icon: Twitter, label: "Twitter" }];
const LEVELS: Record<string, string> = { "entry-level": "Entry level", "mid-level": "Mid level", "senior-level": "Senior level", expert: "Expert" }, PLACES: Record<string, string> = { remote: "Remote", hybrid: "Hybrid", onsite: "On site" };
const monthOf = (value: string) => new Date(value).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
/** Work history keeps "Present" for a job someone still has, and older profiles hold dates written by hand. */
const workDate = (value?: string) => !value || value === "Present" ? "now" : Number.isNaN(Date.parse(value)) ? value : monthOf(value);
const web = (url?: string) => !!url && /^https?:\/\//i.test(url);

export default function CandidateDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const candidateId = params?.id as string;
  const { isRecruiter, sessionChecked, user } = useAuth();
  const { data: engagement, isError: engagementError } = useGetCandidateEngagementQuery(candidateId,
    { skip: !candidateId || !sessionChecked || !isRecruiter });
  const [updateEngagement, { isLoading: managing }] = useUpdateCandidateEngagementMutation();
  const [createConversation, { isLoading: startingConversation }] = useCreateConversationMutation();
  const changeEngagement = async (action: "save" | "shortlist" | "remove") => {
    try {
      await updateEngagement({ id: candidateId, action }).unwrap();
      toast.success(action === "remove" ? "Removed from your talent list" : action === "save" ? "Candidate saved" : "Added to company talent shortlist");
    } catch (error: any) { toast.error(error?.data?.message || "Could not update candidate"); }
  };
  const startConversation = async () => {
    if (!engagement?.canMessage || !engagement.userId) return;
    try {
      await createConversation({ participants: engagement.userId }).unwrap();
      router.push("/recruiter/messages");
    } catch (error: any) { toast.error(error?.data?.message || "Messaging unavailable for this candidate"); }
  };
  const {
    data: response,
    isLoading,
    error,
  } = useGetSeekerByIdQuery(params?.id as string);
  const seeker = response?.data;
  if (isLoading) return <DetailLoading what="profile" />;
  if (error || !seeker) return <div className="jh-container py-20"><EmptyState title="Profile not found" description="It may have been removed, or its owner chose to hide it."><Link href="/candidates" className={buttonVariants()}>See all candidates</Link></EmptyState></div>;

  const links = [...SOCIAL_CONFIG.map((s) => ({ ...s, link: seeker.socialProfiles?.[s.key] })), { key: "portfolio", icon: Globe, label: "Portfolio", link: seeker.portfolio }].filter((s) => web(s.link));
  const start = seeker.availability && (seeker.availability === "immediately" ? "Can start now" : `Can start in ${seeker.availability.replace("-", " ")}`);
  const own = !!user && String(seeker.userId?._id) === String(user._id);
  const name = seeker.userId?.name || "Name not shown", title = "font-bold wrap-break-word text-ink", note = "text-note text-ink-soft", text = "text-field whitespace-pre-line text-ink-soft";
  return (
    <div className="bg-canvas">
      <section className="border-b border-line bg-white pt-10 pb-9"><div className="jh-container flex flex-wrap items-center gap-6">
        <Avatar name={seeker.userId?.name} src={seeker.userId?.image} className="size-28" />
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-2 max-sm:basis-full"><h1 className="text-page leading-[1.15] font-bold tracking-[-.025em] wrap-break-word text-ink sm:text-title">{name}</h1>{seeker.designation && <p className="text-lg text-ink-soft">{seeker.designation}</p>}
          <Facts items={[[MapPin, seeker.userLocation], [Briefcase, seeker.totalExperience && `${/^\d+$/.test(seeker.totalExperience) ? `${seeker.totalExperience} ${seeker.totalExperience === "1" ? "year" : "years"}` : seeker.totalExperience} of experience`], [CalendarCheck, start]]} /></div>
        {isRecruiter && !engagementError && <div role="group" aria-label="Candidate actions" className="flex flex-wrap gap-2.5">
          {engagement?.canMessage && <Button disabled={startingConversation} onClick={() => void startConversation()}><MessageCircle />Message</Button>}
          <Button disabled={managing || !engagement || engagement.status === "shortlisted"} variant={engagement?.canMessage ? "outline" : "default"} onClick={() => void changeEngagement("shortlist")}>{engagement?.status === "shortlisted" ? "On talent shortlist" : "Shortlist talent"}</Button>
          <Button disabled={managing || !engagement} variant="outline" onClick={() => void changeEngagement(engagement?.status === "none" ? "save" : "remove")}><Bookmark />{!engagement || engagement.status === "none" ? "Save" : "Remove from list"}</Button>
          {engagement?.application && <Link href="/recruiter/applicants" className={buttonVariants({ variant: "outline" })}>See application</Link>}</div>}
      </div></section>
      <div className="jh-container pt-8 pb-18"><Columns main={<>
        <Panel title="About"><p className="leading-relaxed whitespace-pre-line text-ink">{seeker.aboutMe || "Nothing written yet."}</p></Panel>
        {seeker.workExperiences?.length > 0 && <Panel title="Work experience"><Rows className="*:first:pt-1 *:last:pb-0">{seeker.workExperiences.map((work: any, i: number) => <li key={i} className="space-y-1"><h3 className={title}>{work.position}{work.companyName && `, ${work.companyName}`}</h3><p className={note}>{workDate(work.durationFrom)} to {workDate(work.durationTo)}</p>
          {work.responsibilities?.length === 1 ? <p className={text}>{work.responsibilities[0]}</p> : work.responsibilities?.length > 1 && <ul className="list-disc space-y-1 pl-5 text-field text-ink-soft">{work.responsibilities.map((item: string, j: number) => <li key={j}>{item}</li>)}</ul>}</li>)}</Rows></Panel>}
        {seeker.recentProjects?.length > 0 && <Panel title="Projects"><Rows className="*:first:pt-1 *:last:pb-0">{seeker.recentProjects.map((project: any, i: number) => { const link = project.link || project.live_url; return (
          <li key={i} className="space-y-1"><div className="flex flex-wrap items-center justify-between gap-x-4"><h3 className={title}>{project.projectName || project.project_name}</h3>{web(link) && <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline">Open project<ExternalLink aria-hidden="true" className="size-4" /></a>}</div>{project.description && <p className={text}>{project.description}</p>}</li>); })}</Rows></Panel>}
        {seeker.educations?.length > 0 && <Panel title="Education"><Rows className="*:first:pt-1 *:last:pb-0">{seeker.educations.map((edu: any, i: number) => <li key={i} className="space-y-1"><h3 className={title}>{edu.degree}</h3><p className={note}>{[edu.school, formatEduYear(edu.year)].filter(Boolean).join(", ")}</p></li>)}</Rows></Panel>}
      </>} side={<>
        {/* Private resumes are available only through authenticated application access. */}
        {seeker.skills?.length > 0 && <Panel title="Skills"><Tags variant="brand" items={seeker.skills} /></Panel>}
        {seeker.badges?.length > 0 && <Panel title="Badges"><ul className="space-y-3.5">{seeker.badges.map((badge: { skill: string; earnedAt?: string }) => <li key={badge.skill} className="flex items-center gap-3"><span className="grid size-11.5 shrink-0 place-items-center rounded-full bg-brand-100 text-brand"><BadgeCheck aria-hidden="true" className="size-6" strokeWidth={1.8} /></span><div className="min-w-0"><p className="text-field font-bold text-ink">{badge.skill}</p><p className={note}>Passed on JobHub{badge.earnedAt && ` in ${monthOf(badge.earnedAt)}`}</p></div></li>)}</ul></Panel>}
        {(seeker.experienceLevel || seeker.jobType) && <Panel title="Work details"><Pairs items={[["Level", LEVELS[seeker.experienceLevel]], ["Wants", PLACES[seeker.jobType]]]} /></Panel>}
        {links.length > 0 && <Panel title="Links"><ul>{links.map(({ key, icon: Icon, label, link }) => <li key={key}><a href={link} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 text-field font-medium text-ink hover:text-brand"><Icon aria-hidden="true" className="size-4.5" />{label}<ExternalLink aria-hidden="true" className="ml-auto size-4 text-ink-soft" /></a></li>)}</ul></Panel>}
        <p className="flex gap-2.5 rounded-xl bg-brand-100 px-4 py-3.5 text-sm leading-normal font-medium text-brand-700"><Lock aria-hidden="true" className="size-4.75 shrink-0" />{own ? seeker.privacy?.profileVisibility === "public" ? "This is your profile as others see it." : "This is your profile as employers would see it. It is private now, so only you can open this page." : isRecruiter && engagementError ? "Join or create a company to save and message candidates." : isRecruiter && engagement?.canMessage ? "Your talent list is shared with your team. Applications to your jobs are kept separately." : `Email and phone show after ${name.split(" ")[0]} applies to one of your jobs.`}</p>
      </>} /></div>
    </div>
  );
}
