"use client";

import { useEffect, useRef, useState } from "react";
import { Card } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Calendar as CalendarIcon,
  Clock,
  Video,
  MapPin,
  ExternalLink,
  User,
  Sparkles,
  Loader2,
  Shield,
  Briefcase,
  CheckCircle,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/src/lib/utils";
import gsap from "gsap";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/src/components/ui/dialog";
import Link from "next/link";
import CalendarButton from "@/src/components/interviews/CalendarButton";
import ChooseTime from "@/src/components/interviews/ChooseTime";
import { useGetMyInterviewsQuery } from "@/src/redux/features/interviews/interviewsApi";

export default function JobSeekerInterviewsPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [prepOpen, setPrepOpen] = useState(false);
  const { data: interviews = [], isLoading } = useGetMyInterviewsQuery({
    role: "interviewee",
  });

  const upcomingInterviews = interviews.filter(
    (i: any) => i.status === "scheduled",
  );
  const pastInterviews = interviews.filter(
    (i: any) => i.status !== "scheduled",
  );

  useEffect(() => {
    if (!isLoading) {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          ".interview-header",
          { opacity: 0, y: -20 },
          { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" },
        );
        gsap.fromTo(
          ".interview-card",
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.08,
            delay: 0.2,
            ease: "power2.out",
          },
        );
        gsap.fromTo(
          ".sidebar-card",
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            stagger: 0.12,
            delay: 0.35,
            ease: "power2.out",
          },
        );
      }, containerRef);
      return () => ctx.revert();
    }
  }, [isLoading]);

  return (
    <JobSeekerLayout>
      <div ref={containerRef} className="mx-auto max-w-7xl space-y-8">
        <section className="interview-header relative overflow-hidden rounded-3xl bg-ink p-7 text-white shadow-2xl md:p-9">
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/20 to-transparent" />

          <div className="relative z-10 grid gap-7 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-bold text-white/90 backdrop-blur-sm">
                <CalendarIcon className="h-4 w-4" />
                <span>Interview Schedule</span>
              </div>
              <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
                Stay ready for every interview.
              </h1>
              <p className="mt-3 max-w-2xl text-base font-medium leading-7 text-white/75">
                Manage upcoming sessions, meeting links, interviewer details,
                and past interview history in one focused view.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:w-[520px]">
              {[
                { icon: CalendarIcon, label: `${interviews.length} Total` },
                { icon: Clock, label: `${upcomingInterviews.length} Upcoming` },
                { icon: Shield, label: "Prepared" },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="rounded-2xl border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white/90 backdrop-blur-sm"
                >
                  <Icon className="mr-2 inline h-4 w-4" />
                  {label}
                </div>
              ))}
            </div>
          </div>
          <Sparkles className="absolute -bottom-8 -right-8 h-40 w-40 text-white/5" />
        </section>

        <ChooseTime />

        <div className="grid grid-cols-1 gap-8 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <Card className="overflow-hidden border border-line bg-white/95 backdrop-blur pt-0">
              <div className="border-b border-line bg-canvas p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft">
                      Upcoming
                    </p>
                    <h2 className="mt-1 text-2xl font-semibold text-ink">
                      Scheduled interviews
                    </h2>
                  </div>
                  {upcomingInterviews.length > 0 && (
                    <Badge className="border border-line bg-canvas px-3 py-1 font-semibold text-ink">
                      <Clock className="mr-2 h-4 w-4" />
                      {upcomingInterviews.length}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="space-y-4 p-5 md:p-6">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center rounded-3xl border border-line bg-canvas py-20">
                    <Loader2 className="mb-4 h-10 w-10 animate-spin text-ink" />
                    <p className="font-semibold text-ink-soft">
                      Synchronizing your schedule...
                    </p>
                  </div>
                ) : upcomingInterviews.length > 0 ? (
                  upcomingInterviews.map((interview: any) => (
                    <InterviewCard key={interview._id} interview={interview} />
                  ))
                ) : (
                  <div className="rounded-3xl border border-dashed border-line bg-canvas py-20 text-center">
                    <CalendarIcon className="mx-auto mb-4 h-12 w-12 text-gray-400" />
                    <h3 className="mb-1 text-lg font-semibold text-ink">
                      No Upcoming Interviews
                    </h3>
                    <p className="mx-auto max-w-sm text-sm text-ink-soft">
                      Your schedule is clear. Interviews will appear here once
                      recruiters schedule them.
                    </p>
                  </div>
                )}
              </div>
            </Card>

            {pastInterviews.length > 0 && (
              <Card className="overflow-hidden border border-line bg-white/95 backdrop-blur">
                <div className="border-b border-line p-5">
                  <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft">
                    History
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold text-ink">
                    Past & other interviews
                  </h2>
                </div>
                <div className="space-y-4 p-5 opacity-80 md:p-6">
                  {pastInterviews.map((interview: any) => (
                    <InterviewCard
                      key={interview._id}
                      interview={interview}
                      isPast
                    />
                  ))}
                </div>
              </Card>
            )}
          </div>

          <aside className="space-y-6">
            <Card className="sidebar-card relative overflow-hidden border-none bg-ink p-6 text-white">
              <div className="absolute right-0 top-0 h-28 w-28 rounded-bl-[3rem] bg-white/10" />
              <div className="relative z-10">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-semibold">Interview Prep</h3>
                <p className="mt-2 text-sm leading-6 text-white/75">
                  Review your profile, resume, and role details before your next
                  session.
                </p>
                <Button type="button" onClick={() => setPrepOpen(true)} className="mt-5 h-11 w-full bg-white font-semibold text-ink hover:bg-gray-200">
                  View Prep Material
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
              <CalendarIcon className="absolute -bottom-8 -right-8 h-40 w-40 rotate-12 text-white/10" />
            </Card>

            <Card className="sidebar-card border border-line bg-white/95 p-6 backdrop-blur">
              <h3 className="mb-4 font-semibold text-ink">
                Quick Statistics
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-canvas p-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft">
                    Total
                  </p>
                  <p className="text-3xl font-semibold text-ink">
                    {interviews.length}
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
                    Upcoming
                  </p>
                  <p className="text-3xl font-semibold text-emerald-700">
                    {upcomingInterviews.length}
                  </p>
                </div>
              </div>
            </Card>
          </aside>
        </div>
        <Dialog open={prepOpen} onOpenChange={setPrepOpen}>
          <DialogContent className="max-w-lg bg-white p-6">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold text-ink">Interview preparation</DialogTitle>
              <DialogDescription>Use this checklist before your next scheduled interview.</DialogDescription>
            </DialogHeader>
            {upcomingInterviews[0] && <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
              <strong>{(upcomingInterviews[0] as any).job_id?.title || "Your next interview"}</strong>
              <p>{new Date((upcomingInterviews[0] as any).date).toLocaleDateString(undefined, { timeZone: "UTC" })}
                {" · "}{(upcomingInterviews[0] as any).start_time}{" "}{(upcomingInterviews[0] as any).timeZone || "UTC"}</p>
            </div>}
            <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-gray-700">
              <li>Review the job description, required skills, and the employer&apos;s public profile.</li>
              <li>Prepare two recent projects with your role, decisions, and measurable outcomes.</li>
              <li>Confirm your time zone, interview duration, and meeting link at least one day beforehand.</li>
              <li>Test your microphone, camera, and connection for online interviews.</li>
              <li>Prepare thoughtful questions about the team, expectations, and next steps.</li>
            </ul>
            <Link href="/job-seeker/profile" className="text-sm font-semibold text-ink underline">Review your candidate profile</Link>
          </DialogContent>
        </Dialog>
      </div>
    </JobSeekerLayout>
  );
}

function InterviewCard({
  interview,
  isPast = false,
}: {
  interview: any;
  isPast?: boolean;
}) {
  return (
    <Card
      className={cn(
       "interview-card group relative overflow-hidden border border-line p-5 transition-all duration-300",
        isPast
          ?"bg-canvas"
          :"bg-white hover:-translate-y-1 hover:border-brand-300",
      )}
    >

      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
        <div className="flex items-start gap-5">
          <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-brand-50 text-ink">
            <span className="text-xs font-semibold uppercase tracking-widest opacity-70">
              {new Date(interview.date).toLocaleString("default", { month: "short", timeZone: "UTC" })}
            </span>
            <span className="text-2xl font-semibold leading-none">
              {new Date(interview.date).getUTCDate()}
            </span>
          </div>
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold text-ink transition-colors group-hover:text-brand">
                {interview.job_id?.title || "Interview"}
              </h3>
              <Badge
                className={cn(
                 " border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide",
                  interview.status ==="scheduled"
                    ?"border-emerald-100 bg-emerald-50 text-emerald-700"
                    :"border-line bg-canvas text-ink-soft",
                )}
              >
                {interview.status}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-soft">
              <div className="flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5">
                <Clock className="h-4 w-4 text-ink" />
                {interview.start_time} - {interview.end_time} ({interview.timeZone || "UTC"})
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5">
                {interview.type === "video" ? (
                  <Video className="h-4 w-4 text-ink" />
                ) : (
                  <MapPin className="h-4 w-4 text-ink" />
                )}
                <span className="capitalize">{interview.type} Interview</span>
              </div>
              {interview.startAt && <p className="mt-2 text-xs text-ink-soft">Your local time: {new Date(interview.startAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</p>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden flex-col items-end sm:flex">
            <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft">
              Interviewer
            </p>
            <p className="text-sm font-semibold text-ink">
              {interview.interviewer?.name || "TBD"}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line bg-canvas shadow-sm">
            {interview.interviewer?.image ? (
              <img
                src={interview.interviewer.image}
                alt={interview.interviewer.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-5 w-5 text-ink-soft" />
            )}
          </div>
        </div>
      </div>

      {!isPast && (interview.meet_link || interview.startAt) && (
        <div className="mt-6 flex items-center justify-between gap-4 border-t border-line pt-5">
          {interview.note && (
            <p className="max-w-[200px] truncate text-xs font-medium italic text-ink-soft sm:max-w-md">
              &ldquo;{interview.note}&rdquo;
            </p>
          )}
          {interview.startAt && <CalendarButton interviewId={interview._id} />}
          {interview.meet_link && <Button
            asChild
            className="ml-auto h-10 shrink-0 bg-ink px-5 font-semibold text-white hover:bg-ink-hover"
          >
            <a
              href={interview.meet_link}
              target="_blank"
              rel="noopener noreferrer"
            >
              Join Session <ExternalLink className="ml-2 h-4 w-4" />
            </a>
          </Button>}
        </div>
      )}
    </Card>
  );
}
