"use client";

import BadgeList from "@/src/components/skill-tests/BadgeList";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Bookmark, Briefcase, Clock, ExternalLink, Github, Globe, Laptop, Linkedin, MapPin, MessageCircle, Twitter } from "lucide-react";
import Avatar from "@/src/components/common/Avatar";
import { EmptyState } from "@/src/components/feedback/StateViews";
import DetailHeader, { DetailCard, Fact } from "@/src/components/public/DetailHeader";
import DetailLoading from "@/src/components/public/DetailLoading";
import { Badge } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { useGetSeekerByIdQuery, useGetCandidateEngagementQuery, useUpdateCandidateEngagementMutation } from "@/src/redux/features/seeker/seekerApi";
import { useCreateConversationMutation } from "@/src/redux/features/conversations/conversationsApi";
import { useAuth } from "@/src/hooks/useAuth";
import { toast } from "sonner";
import { formatDate, formatEduYear } from "@/src/utils/helper";

const SOCIAL_CONFIG = [{ key: "github", icon: Github, label: "GitHub" }, { key: "linkedin", icon: Linkedin, label: "LinkedIn" }, { key: "twitter", icon: Twitter, label: "Twitter" }];
const web = (url?: string) => !!url && /^https?:\/\//i.test(url);

export default function CandidateDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const candidateId = params?.id as string;
  const { isRecruiter, sessionChecked } = useAuth();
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
  return (
    <div className="bg-canvas">
      <DetailHeader back={{ href: "/candidates", label: "All candidates" }} title={seeker.userId?.name || "Name not shown"} subtitle={seeker.designation}
        picture={<Avatar name={seeker.userId?.name} src={seeker.userId?.image} className="size-24 text-3xl" />}
        facts={<>{seeker.userLocation && <Fact icon={MapPin}>{seeker.userLocation}</Fact>}{seeker.totalExperience && <Fact icon={Briefcase}>{seeker.totalExperience} of experience</Fact>}{start && <Fact icon={Clock}>{start}</Fact>}{seeker.jobType && <Fact icon={Laptop}><span className="capitalize">{seeker.jobType}</span></Fact>}</>}
        actions={isRecruiter && !engagementError && <div role="group" aria-label="Candidate actions" className="flex flex-wrap gap-2.5">
          <Button disabled={managing || !engagement} variant="outline" onClick={() => void changeEngagement(engagement?.status === "none" ? "save" : "remove")}><Bookmark />{engagement?.status === "none" ? "Save candidate" : "Remove from talent list"}</Button>
          <Button disabled={managing || !engagement || engagement.status === "shortlisted"} variant="outline" onClick={() => void changeEngagement("shortlist")}>{engagement?.status === "shortlisted" ? "On talent shortlist" : "Shortlist talent"}</Button>
          {engagement?.canMessage && <Button disabled={startingConversation} onClick={() => void startConversation()}><MessageCircle />Message</Button>}
          {engagement?.application && <Link href="/recruiter/applicants" className={buttonVariants({ variant: "outline" })}>Manage job application</Link>}</div>}>
        {isRecruiter && <p className="mt-5 text-sm text-ink-soft">{engagementError ? "Join or create a company to save and message candidates." : engagement && !engagement.canMessage ? "You can write to this person once they apply to one of your jobs and allow contact." : "Your talent list is shared with your team. Applications to your jobs are kept separately."}</p>}
      </DetailHeader>
      <div className="jh-container grid items-start gap-6 py-10 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <DetailCard title="About"><p className="whitespace-pre-line leading-8 text-ink-soft">{seeker.aboutMe || "Nothing written yet."}</p></DetailCard>
          {seeker.workExperiences?.length > 0 && <DetailCard title="Work experience"><ol className="space-y-7">{seeker.workExperiences.map((work: any, i: number) => (
            <li key={i} className="relative pl-7 before:absolute before:left-0 before:top-2 before:size-3 before:rounded-full before:border-2 before:border-brand not-last:after:absolute not-last:after:left-[5px] not-last:after:top-6 not-last:after:-bottom-6 not-last:after:w-0.5 not-last:after:bg-line">
              <div className="flex flex-wrap justify-between gap-x-4"><h3 className="font-semibold text-ink">{work.position}</h3><p className="text-sm text-ink-soft">{formatDate(work.durationFrom)} to {work.durationTo ? formatDate(work.durationTo) : "now"}</p></div><p className="text-sm text-ink-soft">{work.companyName}</p>
              {work.responsibilities?.length > 0 && <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6 text-ink-soft marker:text-gray-400">{work.responsibilities.map((r: string, j: number) => <li key={j}>{r}</li>)}</ul>}</li>))}</ol></DetailCard>}
          {seeker.recentProjects?.length > 0 && <DetailCard title="Projects"><ul className="space-y-6">{seeker.recentProjects.map((project: any, i: number) => { const link = project.link || project.live_url; return (
            <li key={i}><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-semibold text-ink">{project.projectName || project.project_name}</h3>{web(link) && <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">Open project<ExternalLink aria-hidden="true" className="size-4" /></a>}</div>
              {project.description && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink-soft">{project.description}</p>}</li>); })}</ul></DetailCard>}
          {seeker.educations?.length > 0 && <DetailCard title="Education"><ul className="space-y-4">{seeker.educations.map((edu: any, i: number) => <li key={i}><p className="font-semibold text-ink">{edu.degree}</p><p className="text-sm text-ink-soft">{edu.school} · {formatEduYear(edu.year)}</p></li>)}</ul></DetailCard>}
        </div>
        {/* Private resumes are available only through authenticated application access. */}
        <aside className="min-w-0 space-y-6">
          {seeker.skills?.length > 0 && <DetailCard title="Skills"><BadgeList skills={(seeker.badges || []).map((badge: { skill: string }) => badge.skill)} /><ul className="mt-3 flex flex-wrap gap-2">{seeker.skills.map((skill: string) => <li key={skill}><Badge variant="secondary" className="px-3 py-1 text-sm">{skill}</Badge></li>)}</ul></DetailCard>}
          {links.length > 0 && <DetailCard title="Links"><ul className="space-y-1">{links.map(({ key, icon: Icon, label, link }) => <li key={key}><a href={link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium text-ink hover:bg-brand-50 hover:text-brand"><Icon aria-hidden="true" className="size-4.5" />{label}<ExternalLink aria-hidden="true" className="ml-auto size-4 text-gray-400" /></a></li>)}</ul></DetailCard>}
        </aside>
      </div>
    </div>
  );
}
