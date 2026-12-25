"use client";
import { useState } from "react";
import { CalendarCheck, Send } from "lucide-react";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { Who } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogBar, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { Notice } from "@/src/components/ui/notice";
import { RadioCards } from "@/src/components/ui/radio-cards";
import { Textarea } from "@/src/components/ui/textarea";
import { useApplication } from "@/src/hooks/useApplication";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { clockTime, fullDay, weekday } from "@/src/lib/dates";
import { localZone } from "@/src/lib/interviewTimes";
import { useBookInterviewMutation, type InterviewInvite } from "@/src/redux/features/interviews/invitesApi";

const KINDS: Record<string, string> = { video: "Video call", audio: "Phone call", "in-person": "Meeting" };
/** The candidate picks one of the times an employer offers, or writes that none of them fit. */
export default function ChooseTime({ invite, onClose }: { invite: InterviewInvite; onClose: () => void }) {
  const slots = invite.slots.filter((slot) => slot.startAt !== invite.bookedFor), booked = invite.status === "booked";
  const [picked, setPicked] = useState(slots[0]?.startAt || ""), [text, setText] = useState("");
  const [book, { isLoading }] = useBookInterviewMutation(), { message, opening } = useApplication(invite.application_id);
  const zone = localZone(), who = typeof invite.interviewer === "object" ? invite.interviewer?.name : undefined, company = invite.companyId?.companyName || "Company", writing = !!text.trim();
  // Someone else may take a time while this is open.
  const choice = slots.some((slot) => slot.startAt === picked) ? picked : "";
  const confirm = async () => {
    try { await book({ id: invite._id, startAt: choice }).unwrap(); toast.success(booked ? "Interview moved. We told the employer." : "Interview booked. We told the employer."); onClose(); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "This time could not be booked. Please pick another one.")); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="gap-6 sm:max-w-160 sm:p-7"><DialogHeader><DialogTitle>{booked ? "Choose another time" : "Choose a time"}</DialogTitle><DialogDescription className="sr-only">{invite.job_id?.title} at {company}</DialogDescription></DialogHeader>
    <Who picture={<CompanyLogo name={company} src={invite.companyId?.companyLogo} className="size-11.5" />} name={invite.job_id?.title || "Interview"} note={`${KINDS[invite.type] || "Interview"}${who ? ` with ${who}` : ""}, ${invite.durationMinutes} minutes`} />
    {invite.note && <p className="text-field leading-relaxed whitespace-pre-wrap text-ink">{invite.note}</p>}
    {slots.length ? <RadioCards name="time" legend={`Times are shown for ${(zone.split("/").pop() || zone).replace(/_/g, " ")}`} value={writing ? "" : choice} onChange={(value) => { setPicked(value); setText(""); }}
      options={slots.map((slot) => ({ value: slot.startAt, label: fullDay(slot.startAt), note: `${clockTime(slot.startAt)} to ${clockTime(slot.endAt)}` }))} />
      : <Notice tone="warning">All of these times are taken or have passed. Ask for new ones here.</Notice>}
    <Field id="other-times" label="None of these fit?"><Textarea id="other-times" rows={2} maxLength={1000} placeholder="Write the days and hours that work for you" value={text} onChange={(event) => setText(event.target.value)} /></Field>
    <DialogBar><Button variant="outline" onClick={onClose}>{booked ? "Keep my time" : "Not now"}</Button>
      {writing ? <Button loading={opening} onClick={() => void message(`About the interview for ${invite.job_id?.title || "the job"}: ${text.trim()}`)}>{!opening && <Send />}Send to {who?.split(" ")[0] || company}</Button>
        : <Button disabled={!choice} loading={isLoading} onClick={() => void confirm()}>{!isLoading && <CalendarCheck />}{choice ? `Book ${weekday(choice)} ${clockTime(choice)}` : "Book"}</Button>}</DialogBar>
  </DialogContent></Dialog>;
}
