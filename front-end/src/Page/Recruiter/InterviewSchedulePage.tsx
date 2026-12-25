"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/src/components/ui/dialog";
import { Label } from "@/src/components/ui/label";
import { Input } from "@/src/components/ui/input";
import { Button } from "@/src/components/ui/button";
import { Card } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import {
  Calendar as CalendarIcon,
  Clock,
  Video,
  MapPin,
  MoreVertical,
  User,
  Search,
  Filter,
  Shield,
  Loader2,
  ArrowUpRight,
} from "lucide-react";
import { cn } from "@/src/lib/utils";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import CalendarButton from "@/src/components/interviews/CalendarButton";
import OpenInvites from "@/src/components/interviews/OpenInvites";
import { useToast } from "@/src/hooks/use-toast";
import { useGetTeamQuery } from "@/src/redux/features/hiring/hiringApi";
import {
  useGetMyInterviewsQuery,
  useRescheduleInterviewMutation,
  useUpdateInterviewStatusMutation,
} from "@/src/redux/features/interviews/interviewsApi";
import { confirmAction } from "@/src/lib/confirm";

export default function InterviewSchedulePage() {
  const { data: interviews = [], isLoading } = useGetMyInterviewsQuery({
    role: "interviewer",
  });
  const [selectedInterview, setSelectedInterview] = useState<any>(null);
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);

  const upcomingInterviews = interviews.filter(
    (i: any) => i.status === "scheduled",
  );
  const pastInterviews = interviews.filter(
    (i: any) => i.status !== "scheduled",
  );
  const completedCount = pastInterviews.filter(
    (i: any) => i.status === "completed",
  ).length;
  const cancelledCount = pastInterviews.filter(
    (i: any) => i.status === "cancelled",
  ).length;

  return (
    <RecruiterLayout>
      <div className="animate-in fade-in mx-auto max-w-7xl space-y-8 duration-700">
        <section className="relative overflow-hidden rounded-3xl bg-ink p-7 text-white shadow-2xl md:p-9">
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/20 to-transparent" />
          <div className="relative z-10 grid gap-7 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-bold text-white/90 backdrop-blur-sm">
                <Shield className="h-4 w-4" />
                <span>Recruiter Interview Calendar</span>
              </div>
              <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
                Recruitment Schedule
              </h1>
              <p className="mt-3 max-w-2xl text-base font-medium leading-7 text-white/75">
                Oversee candidate interviews, reschedule sessions, and launch
                meetings from one organized calendar workspace.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Upcoming", value: upcomingInterviews.length },
                { label: "Complete", value: completedCount },
                { label: "Canceled", value: cancelledCount },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-center backdrop-blur-sm"
                >
                  <p className="text-2xl font-semibold">{item.value}</p>
                  <p className="text-xs font-semibold uppercase tracking-widest text-white/65">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <OpenInvites />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
          {/* Sidebar Stats */}
          <div className="space-y-6 lg:col-span-1">
            <Card className="overflow-hidden border-none bg-ink p-6 text-white">
              <p className="mb-1 text-sm font-semibold uppercase tracking-widest text-white/60">
                Scheduled Queue
              </p>
              <p className="mb-5 text-4xl font-semibold">
                {upcomingInterviews.length}
              </p>
              <div className="space-y-3">
                {upcomingInterviews.slice(0, 3).map((interview: any) => (
                  <div
                    key={interview._id}
                    className="flex items-center gap-3 rounded-2xl bg-white/10 p-3"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                      <Clock className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">
                        {interview.start_time}
                      </p>
                      <p className="max-w-[140px] truncate text-xs font-semibold text-white/65">
                        {interview.interviewee?.name || "Candidate"}
                      </p>
                    </div>
                  </div>
                ))}
                {!upcomingInterviews.length && (
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm font-semibold text-white/70">
                    No scheduled sessions yet.
                  </div>
                )}
              </div>
            </Card>

            <Card className="border border-line bg-white/95 p-6 backdrop-blur">
              <h3 className="mb-5 font-semibold text-ink">
                Status Overview
              </h3>
              <div className="space-y-4">
                {[
                  {
                    label: "Scheduled",
                    count: upcomingInterviews.length,
                    color: "bg-ink",
                  },
                  {
                    label: "Completed",
                    count: completedCount,
                    color: "bg-emerald-500",
                  },
                  {
                    label: "Cancelled",
                    count: cancelledCount,
                    color: "bg-red-500",
                  },
                ].map((stat) => (
                  <div key={stat.label}>
                    <div className="mb-1.5 flex items-center justify-between text-sm font-semibold">
                      <span className="text-ink-soft">{stat.label}</span>
                      <span className="text-ink">{stat.count}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
                      <div
                        className={cn("h-full rounded-full", stat.color)}
                        style={{
                          width: `${
                            stat.count > 0
                              ? (stat.count / (interviews.length || 1)) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Main Schedule List */}
          <div className="space-y-6 lg:col-span-3">
            <div className="space-y-4">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center rounded-3xl border border-line bg-white py-20 shadow-sm">
                  <Loader2 className="h-10 w-10 animate-spin text-ink" />
                  <p className="mt-4 font-medium text-ink-soft">
                    Syncing your recruitment schedule...
                  </p>
                </div>
              ) : interviews.length > 0 ? (
                interviews.map((interview: any) => (
                  <RecruiterInterviewCard
                    key={interview._id}
                    interview={interview}
                    onReschedule={() => {
                      setSelectedInterview(interview);
                      setIsRescheduleOpen(true);
                    }}
                  />
                ))
              ) : (
                <div className="rounded-3xl border-2 border-dashed border-line bg-white py-24 text-center shadow-sm">
                  <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-canvas">
                    <CalendarIcon className="h-10 w-10 text-gray-400" />
                  </div>
                  <h3 className="text-2xl font-semibold text-ink">
                    No Interviews Scheduled
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-ink-soft">
                    Your schedule is currently clear. Interviews will appear
                    here once you coordinate with candidates.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <RescheduleDialog
        isOpen={isRescheduleOpen}
        onClose={() => setIsRescheduleOpen(false)}
        interview={selectedInterview}
      />
    </RecruiterLayout>
  );
}

function RescheduleDialog({
  isOpen,
  onClose,
  interview,
}: {
  isOpen: boolean;
  onClose: () => void;
  interview: any;
}) {
  const { toast } = useToast();
  const [rescheduleInterview, { isLoading }] = useRescheduleInterviewMutation();

  // Format date to YYYY-MM-DD for input
  const initialDate = interview
    ? new Date(interview.date).toISOString().split("T")[0]
    : "";
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(interview?.start_time || "");
  const [endTime, setEndTime] = useState(interview?.end_time || "");
  const [timeZone, setTimeZone] = useState(interview?.timeZone || "UTC");
  const [meetingLink, setMeetingLink] = useState(interview?.meet_link || "");
  const [assignedInterviewer, setAssignedInterviewer] = useState(interview?.interviewer?._id || interview?.interviewer || "");
  const { data: teamResponse } = useGetTeamQuery();
  const workspace = teamResponse?.data.workspace;

  // Reset state when interview changes or dialog opens
  useEffect(() => {
    if (interview) {
      setDate(new Date(interview.date).toISOString().split("T")[0]);
      setStartTime(interview.start_time);
      setEndTime(interview.end_time);
      setTimeZone(interview.timeZone || "UTC");
      setMeetingLink(interview.meet_link || "");
      setAssignedInterviewer(interview.interviewer?._id || interview.interviewer || "");
    }
  }, [interview]);

  const handleReschedule = async () => {
    if (endTime <= startTime) return toast({ title: "Invalid time range", description: "End must be after start", variant: "destructive" });
    try {
      await rescheduleInterview({
        interviewId: interview._id,
        date,
        start_time: startTime,
        end_time: endTime,
        timeZone,
        meet_link: meetingLink,
        ...(assignedInterviewer ? { interviewer: assignedInterviewer } : {}),
      }).unwrap();

      toast({
        title: "Session Rescheduled",
        description: "The interview time has been updated successfully.",
      });
      onClose();
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error?.data?.message || "Failed to reschedule the interview. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (!interview) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="overflow-hidden border-none bg-white p-8 sm:max-w-[425px]">
        <DialogHeader className="mb-6">
          <DialogTitle className="text-2xl font-semibold text-ink tracking-tight">
            Reschedule Session
          </DialogTitle>
          <p className="text-sm font-medium text-ink-soft">
            Updating session for{" "}
            <span className="font-bold text-ink">
              {interview.interviewee?.name}
            </span>
          </p>
        </DialogHeader>

        <div className="space-y-6">
          <div className="space-y-2">
            <Label className="ml-1 text-xs font-semibold uppercase tracking-widest text-ink-soft">
              Interview Date
            </Label>
            <Input
              type="date"
              value={date}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setDate(e.target.value)
              }
             
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="ml-1 text-xs font-semibold uppercase tracking-widest text-ink-soft">
                Start Time
              </Label>
              <Input
                type="time"
                value={startTime}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setStartTime(e.target.value)
                }
               
              />
            </div>
            <div className="space-y-2">
              <Label className="ml-1 text-xs font-semibold uppercase tracking-widest text-ink-soft">
                End Time
              </Label>
              <Input
                type="time"
                value={endTime}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setEndTime(e.target.value)
                }
               
              />
            </div>
          </div>
          <div className="space-y-2"><Label htmlFor="interview-timezone">IANA time zone</Label>
            <Input id="interview-timezone" required value={timeZone} maxLength={64} onChange={e => setTimeZone(e.target.value)}
              placeholder="e.g. Asia/Dhaka" list="reschedule-timezones" />
            <datalist id="reschedule-timezones"><option value="UTC"/><option value="Asia/Dhaka"/><option value="America/New_York"/><option value="Europe/London"/></datalist>
          </div>
          <div className="space-y-2"><Label htmlFor="reschedule-meeting-link">Meeting URL (HTTPS, optional)</Label>
            <Input id="reschedule-meeting-link" type="url" value={meetingLink} onChange={e => setMeetingLink(e.target.value)} placeholder="https://..." />
          </div>
          {workspace && <div className="space-y-2"><Label htmlFor="reschedule-interviewer">Assigned interviewer</Label>
            <select id="reschedule-interviewer" value={assignedInterviewer} onChange={e => setAssignedInterviewer(e.target.value)}
              className="h-11 w-full border border-gray-200 bg-white px-3 text-sm">
              <option value={workspace.company.userId}>Company owner</option>
              {workspace.members.filter(m => m.status === "active" && Boolean(m.userId)).map(m =>
                <option key={m._id} value={m.userId}>{m.email} ({m.role})</option>)}
            </select>
          </div>}
        </div>

        <DialogFooter className="mt-8 gap-3 sm:gap-0">
          <Button
            variant="ghost"
            onClick={onClose}
            className="flex-1 font-semibold text-ink-soft hover:bg-canvas sm:flex-none"
          >
            Cancel
          </Button>
          <Button
            onClick={handleReschedule}
            disabled={isLoading}
            className="h-12 flex-1 bg-ink px-8 font-semibold text-white transition-all hover:bg-ink-hover active:scale-95 sm:flex-none"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Updating...
              </>
            ) : (
              "Confirm Schedule"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RecruiterInterviewCard({
  interview,
  onReschedule,
}: {
  interview: any;
  onReschedule: () => void;
}) {
  const { toast } = useToast();
  const [changeStatus, { isLoading: updating }] = useUpdateInterviewStatusMutation();
  const canLaunch = typeof interview.meet_link === "string" && /^https:\/\//i.test(interview.meet_link);
  const handleLaunchSession = () => {
    if (canLaunch) window.open(interview.meet_link, "_blank", "noopener,noreferrer");
  };
  const setStatus = async (status: "completed" | "cancelled") => {
    if (status === "cancelled" && !await confirmAction({ title: "Cancel this interview?", description: "The candidate will be told.", confirmLabel: "Cancel interview", danger: true })) return;
    try { await changeStatus({ interviewId: interview._id, status }).unwrap();
      toast({ title: status === "completed" ? "Interview completed" : "Interview cancelled" });
    } catch (error: any) { toast({ title: "Unable to update interview", description: error?.data?.message || "Please retry", variant: "destructive" }); }
  };

  return (
    <Card className="group relative overflow-hidden border border-line bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-300">
      <div className="p-6">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-5">
            <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-2xl border border-line bg-canvas shadow-sm">
              {interview.interviewee?.image ? (
                <img
                  src={interview.interviewee.image}
                  alt={interview.interviewee.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-canvas text-ink">
                  <User className="h-6 w-6" />
                </div>
              )}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-ink transition-colors group-hover:text-brand">
                {interview.job_id?.title || "Job Title"}
              </h3>
              <p className="text-sm font-medium text-ink-soft">
                Candidate:{" "}
                <span className="font-bold text-ink">
                  {interview.interviewee?.name || "Unknown Candidate"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 rounded-2xl border border-line bg-canvas px-4 py-2">
              <CalendarIcon className="h-4 w-4 text-ink" />
              <span className="text-sm font-bold text-ink">
                {new Date(interview.date).toLocaleDateString(undefined, { timeZone: "UTC" })}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-line bg-canvas px-4 py-2">
              <Clock className="h-4 w-4 text-ink" />
              <span className="text-sm font-bold text-ink">
                {interview.start_time} ({interview.timeZone || "UTC"})
              </span>
            </div>
            <Badge
              className={cn(
               "border-none px-3 py-1 text-xs font-semibold uppercase",
                interview.status ==="scheduled"
                  ?"bg-emerald-50 text-emerald-700 shadow-emerald-100"
                  :"bg-canvas text-ink-soft",
              )}
            >
              {interview.status}
            </Badge>

          </div>
        </div>

        <div className="mt-6 flex flex-col justify-between gap-4 border-t border-line pt-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-sm text-ink-soft">
            {interview.type === "video" ? (
              <Video className="h-4 w-4" />
            ) : (
              <MapPin className="h-4 w-4" />
            )}
            <span className="font-bold capitalize tracking-tight">
              {interview.type} Interview
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {interview.status === "scheduled" && interview.startAt && <CalendarButton interviewId={interview._id} />}
            {interview.status === "scheduled" && (
              <Button
                variant="outline"
                onClick={onReschedule}
                className="h-10 border-line text-xs font-semibold text-ink hover:bg-canvas"
              >
                Reschedule
              </Button>
            )}
            {interview.status === "scheduled" && <>
              <Button type="button" disabled={updating} variant="outline" onClick={() => void setStatus("completed")}
                className="h-10 border-emerald-300 text-xs font-semibold text-emerald-700">Complete</Button>
              <Button type="button" disabled={updating} variant="outline" onClick={() => void setStatus("cancelled")}
                className="h-10 border-red-200 text-xs font-semibold text-red-700">Cancel interview</Button>
            </>}
            {canLaunch && interview.status === "scheduled" && (
              <Button
                onClick={handleLaunchSession}
                className="h-10 bg-ink px-6 text-xs font-semibold text-white transition-all hover:bg-ink-hover active:scale-95"
              >
                Launch Session
                <ArrowUpRight className="ml-2 h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
