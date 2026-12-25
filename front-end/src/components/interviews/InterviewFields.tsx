"use client";
import { useId } from "react";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { localZone } from "@/src/lib/interviewTimes";
import { useGetTeamQuery } from "@/src/redux/features/hiring/hiringApi";

export interface InterviewPlan { date: string; start_time: string; end_time: string; timeZone: string; type: "video" | "audio" | "in-person"; meet_link: string; interviewer: string }
export const newPlan = (): InterviewPlan => ({ date: "", start_time: "09:00", end_time: "10:00", timeZone: localZone(), type: "video", meet_link: "", interviewer: "" });
export const TIME_ZONES = ["UTC", "Asia/Dhaka", "Asia/Dubai", "Asia/Kolkata", "Europe/London", "Europe/Berlin", "America/New_York", "America/Los_Angeles"];

/** Day, time, place and person of one interview. The kind can only be set when it is new. */
export default function InterviewFields({ plan, onChange, existing }: { plan: InterviewPlan; onChange: (plan: InterviewPlan) => void; existing?: boolean }) {
  const id = useId(), { data: team } = useGetTeamQuery(), workspace = team?.data.workspace;
  const field = (name: keyof InterviewPlan) => ({ id: `${id}-${name}`, value: plan[name], onChange: (event: { target: { value: string } }) => onChange({ ...plan, [name]: event.target.value }) });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field id={`${id}-date`} label="Date" className="sm:col-span-2"><Input type="date" required min={new Date().toISOString().slice(0, 10)} {...field("date")} /></Field>
      <Field id={`${id}-start_time`} label="From"><Input type="time" required {...field("start_time")} /></Field>
      <Field id={`${id}-end_time`} label="Until"><Input type="time" required {...field("end_time")} /></Field>
      <Field id={`${id}-timeZone`} label="Time zone" className={existing ? "sm:col-span-2" : ""}><Input required maxLength={64} list={`${id}-zones`} {...field("timeZone")} /><datalist id={`${id}-zones`}>{TIME_ZONES.map((zone) => <option key={zone} value={zone} />)}</datalist></Field>
      {!existing && <Field id={`${id}-type`} label="Kind"><NativeSelect {...field("type")}><option value="video">Video call</option><option value="audio">Phone call</option><option value="in-person">In person</option></NativeSelect></Field>}
      {workspace && <Field id={`${id}-interviewer`} label="Interviewer" className="sm:col-span-2"><NativeSelect {...field("interviewer")}>{!existing && <option value="">Me</option>}<option value={workspace.company.userId}>Company owner</option>
        {workspace.members.filter((member) => member.status === "active" && member.userId).map((member) => <option key={member._id} value={member.userId}>{member.email} ({member.role})</option>)}</NativeSelect></Field>}
      <Field id={`${id}-meet_link`} label="Meeting link (optional)" className="sm:col-span-2"><Input type="url" placeholder="https://" {...field("meet_link")} /></Field>
    </div>
  );
}
