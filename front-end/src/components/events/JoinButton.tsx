"use client";
import Link from "next/link";
import { BellPlus, Check } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { signInPath } from "@/src/lib/signIn";
import { useJoinEventMutation } from "@/src/redux/features/events/eventsApi";

/** Joining gives access to the chats and a reminder before the start. `remind` is the wording before an event. */
export default function JoinButton({ event, remind, onDark }: { event: { _id: string; title: string; startsAt: string; registered: boolean }; remind?: boolean; onDark?: boolean }) {
  const { isAuthenticated, isJobSeeker } = useAuth();
  const [join, { isLoading }] = useJoinEventMutation();
  const label = remind ? "Remind me" : "Join event", look = { variant: remind || onDark ? "outline" as const : "default" as const, className: onDark ? "border-transparent" : "" };
  if (!isAuthenticated) return <Link href={signInPath(`/events/${event._id}`)} className={buttonVariants(look)}>{remind && <BellPlus />}{remind ? label : "Sign in to join"}</Link>;
  if (!isJobSeeker) return null;
  return <Button type="button" {...look} variant="outline" loading={isLoading} aria-label={event.registered ? `Leave ${event.title}` : `${label}: ${event.title}`} onClick={async () => {
    if (event.registered && !await confirmAction({ title: "Leave this event?", description: "You will no longer see its chats or get reminders.", confirmLabel: "Leave event" })) return;
    try { await join({ id: event._id, join: !event.registered }).unwrap(); toast.success(event.registered ? "You left the event" : Date.now() < Date.parse(event.startsAt) ? "You joined. We will remind you before it starts." : "You joined. Visit a booth to ask a question."); } catch (error: unknown) { toast.error(apiErrorMessage(error, "This did not work. Please try again.")); }
  }}>{!isLoading && (event.registered ? <Check /> : remind && <BellPlus />)}{event.registered ? remind ? "Reminder is on" : "Leave event" : label}</Button>;
}
