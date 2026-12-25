"use client";
import { Button } from "@/src/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";
import { ui } from "@/src/components/layout/workspaceUi";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { groupByDay, localZone } from "@/src/lib/interviewTimes";
import { useBookInterviewMutation, useGetInterviewInvitesQuery, type InterviewInvite } from "@/src/redux/features/interviews/invitesApi";

function Invite({ invite }: { invite: InterviewInvite }) {
  const [picked, setPicked] = useState("");
  const [moving, setMoving] = useState(false);
  const [book, { isLoading }] = useBookInterviewMutation();
  const booked = invite.status === "booked";
  const title = `${invite.job_id?.title || "Interview"}${invite.companyId?.companyName ? ` at ${invite.companyId.companyName}` : ""}`;
  const confirm = async () => {
    try { await book({ id: invite._id, startAt: picked }).unwrap(); toast.success(booked ? "Interview moved" : "Interview booked"); setMoving(false); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "This time could not be booked")); }
    setPicked("");
  };
  const slots = invite.slots.filter((slot) => slot.startAt !== invite.bookedFor);
  if (booked && !moving) return <li className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm"><span><strong className="text-ink">{title}</strong><br />Booked for {new Date(invite.bookedFor!).toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" })}</span>
    {slots.length > 0 && <Button variant="outline" type="button" onClick={() => setMoving(true)}>Choose another time</Button>}</li>;
  return <li className="py-5"><h3 className="font-semibold text-ink">{title}</h3>
    <p className="mt-1 text-sm text-ink-soft">{invite.durationMinutes} minutes · {invite.type === "in-person" ? "in person" : invite.type}. Times are in your time zone ({localZone()}).</p>
    {invite.note && <p className="mt-2 whitespace-pre-wrap text-sm text-ink">{invite.note}</p>}
    {slots.length ? <div className="mt-4 space-y-4">{groupByDay(slots).map(({ day, slots: times }) => <fieldset key={day}><legend className="text-sm font-medium text-ink">{day}</legend>
      <div className="mt-2 flex flex-wrap gap-2">{times.map((slot) => <label key={slot.startAt} className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-700 ${picked === slot.startAt ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink hover:bg-gray-50"}`}>
        <input type="radio" className="sr-only" name={`time-${invite._id}`} checked={picked === slot.startAt} onChange={() => setPicked(slot.startAt)} />{new Date(slot.startAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</label>)}</div></fieldset>)}</div> :
      <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">All of these times have been taken or have passed. Send the hiring team a message to ask for new ones.</p>}
    <div className="mt-4 flex gap-2">{slots.length > 0 && <Button type="button" disabled={!picked || isLoading} onClick={() => void confirm()}>{isLoading ? "Booking…" : booked ? "Move interview" : "Book this time"}</Button>}
      {booked && <Button variant="outline" type="button" onClick={() => { setMoving(false); setPicked(""); }}>Keep the current time</Button>}</div></li>;
}
/** The candidate's side of self-booking. Nothing to show, nothing on the page. */
export default function ChooseTime() {
  const { data = [] } = useGetInterviewInvitesQuery(undefined, { refetchOnMountOrArgChange: true });
  if (!data.length) return null;
  return <section className={ui.card} aria-labelledby="choose-time"><h2 id="choose-time" className={ui.h2}>Choose your interview time</h2>
    <ul className="divide-y divide-line">{data.map((invite) => <Invite key={invite._id} invite={invite} />)}</ul></section>;
}
