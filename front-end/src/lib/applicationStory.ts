/** What an application looks like to the person who sent it. Pure, so that every page says the same. */
import type { BadgeVariant } from "@/src/components/ui/badge";

export interface StoryOffer { status?: string; expiresAt?: string; sentAt?: string; respondedAt?: string; salary?: number; currency?: string }
export interface StoryApplication {
  status: string; viewedAt?: string; isWithdrawn?: boolean; withdrawnAt?: string; createdAt: string; updatedAt?: string; offer?: StoryOffer;
  stageHistory?: Array<{ from?: string; to: string; at: string; byYou?: boolean; by?: string }>;
  chooseTime?: boolean; interviewAt?: string;
}
const STEPS: Record<string, number> = { applied: 0, under_review: 1, shortlisted: 1, interview: 2, offer: 3, hired: 4 };

export const offerOpen = (offer: StoryOffer | undefined, now = Date.now()) => offer?.status === "sent" && Date.parse(offer.expiresAt || "") > now;
export const isClosed = (row: StoryApplication) => !!row.isWithdrawn || row.status === "rejected";
/** Which of the five steps it has reached, and whether it stopped there. */
export const storyStep = (row: StoryApplication) => {
  const reached = row.status !== "rejected" ? [row.status] : (row.stageHistory || []).map((step) => step.to);
  return { at: Math.max(row.viewedAt ? 1 : 0, ...reached.map((stage) => STEPS[stage] ?? 0)), stopped: isClosed(row) };
};
export const storyTag = (row: StoryApplication, dayText: (value: string) => string, now = Date.now()): { text: string; tone: BadgeVariant } => {
  if (row.isWithdrawn) return { text: "You took it back", tone: "secondary" };
  if (row.status === "rejected") return { text: row.offer?.status === "declined" ? "You said no to the offer" : "Not selected", tone: "secondary" };
  if (row.status === "hired") return { text: "You got the job", tone: "success" };
  if (row.status === "offer") return offerOpen(row.offer, now) ? { text: "You have an offer", tone: "success" } : row.offer?.status === "accepted" ? { text: "You accepted the offer", tone: "success" } : { text: "The offer has ended", tone: "secondary" };
  if (row.chooseTime) return { text: "Choose a time for your interview", tone: "brand" };
  if (row.interviewAt && Date.parse(row.interviewAt) > now) return { text: `Interview on ${dayText(row.interviewAt)}`, tone: "brand" };
  if (row.status === "interview") return { text: "In the interview round", tone: "brand" };
  return storyStep(row).at ? { text: "Read by the employer", tone: "secondary" } : { text: "Sent, not read yet", tone: "secondary" };
};

/** "$88,000" or "EUR 88,000". */
export const amount = (value = 0, currency = "USD") => `${currency === "USD" ? "$" : `${currency} `}${value.toLocaleString("en-US")}`;
export const PAID_FOR: Record<string, string> = { hourly: "an hour", daily: "a day", weekly: "a week", monthly: "a month", yearly: "a year" };
export const CONTRACT_WORDS: Record<string, string> = { permanent: "Permanent", "6-months": "6 months", "12-months": "12 months", "24-months": "24 months", project: "Until the project ends" };
export const trialText = (months?: number) => months === undefined || months === null ? undefined : months ? `${months} ${months === 1 ? "month" : "months"}` : "None";
const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
export const inWords = (count: number) => NUMBERS[count] ?? String(count);
const KINDS: Record<string, string> = { video: "by video", audio: "by phone", "in-person": "in person" };

export interface StoryEvent { title: string; text?: string; at: string }
export interface StoryExtras {
  company: string; sent?: string;
  invite?: { createdAt?: string; slots: unknown[]; durationMinutes: number; type: string };
  interviews?: Array<{ status: string; createdAt?: string; updatedAt?: string; startAt?: string; date: string; endAt?: string; interviewer?: { name?: string } | null }>;
  dayTime: (value: string) => string;
}
/** Everything that happened, newest first. */
export const applicationStory = (row: StoryApplication, { company, sent, invite, interviews = [], dayTime }: StoryExtras, now = Date.now()): StoryEvent[] => {
  const events: StoryEvent[] = [], history = row.stageHistory || [];
  const applied = history.filter((step) => step.to === "applied" && step.byYou);
  if (!applied.length) events.push({ title: "You applied", text: sent, at: row.createdAt });
  applied.forEach((step, index) => events.push({ title: step.from === "withdrawn" ? "You applied again" : "You applied", text: index === applied.length - 1 ? sent : undefined, at: step.at }));
  if (row.viewedAt) {
    const reader = history.find((step) => !step.byYou && Math.abs(Date.parse(step.at) - Date.parse(row.viewedAt!)) < 60_000)?.by;
    events.push({ title: "Your application was read", text: `By ${reader || company}`, at: row.viewedAt });
  }
  for (const step of history) {
    if (step.to === "interview") events.push({ title: `${company} wants to meet you`, text: "You moved on to the interviews.", at: step.at });
    if (step.to === "hired") events.push({ title: "You got the job", text: "Congratulations.", at: step.at });
    if (step.to === "withdrawn") events.push({ title: "You took your application back", at: step.at });
    if (step.to === "rejected" && !step.byYou) events.push({ title: `${company} decided not to go on`, text: "This application is closed.", at: step.at });
  }
  if (invite?.createdAt && invite.slots.length) events.push({ title: `${company} offers ${inWords(invite.slots.length)} ${invite.slots.length === 1 ? "time" : "times"}`, text: `They want to talk for ${invite.durationMinutes} minutes ${KINDS[invite.type] || ""}`.trim() + ".", at: invite.createdAt });
  for (const meeting of interviews) {
    const start = meeting.startAt || meeting.date;
    if (meeting.createdAt) events.push({ title: "Interview planned", text: `${dayTime(start)}${meeting.interviewer?.name ? ` with ${meeting.interviewer.name}` : ""}`, at: meeting.createdAt });
    if (meeting.status === "cancelled" && meeting.updatedAt) events.push({ title: "The interview was called off", text: dayTime(start), at: meeting.updatedAt });
    else if (meeting.status === "completed" || Date.parse(meeting.endAt || start) < now) events.push({ title: "You had the interview", at: meeting.endAt || start });
  }
  const offer = row.offer;
  if (offer?.sentAt) events.push({ title: `${company} sent you an offer`, text: amount(offer.salary, offer.currency), at: offer.sentAt });
  if (offer?.respondedAt) events.push({ title: offer.status === "accepted" ? "You accepted the offer" : "You said no to the offer", at: offer.respondedAt });
  else if (offer?.expiresAt && offer.sentAt && Date.parse(offer.expiresAt) <= now) events.push({ title: "The offer ended without an answer", at: offer.expiresAt });
  return events.map((event, index) => ({ event, index })).sort((a, b) => Date.parse(b.event.at) - Date.parse(a.event.at) || b.index - a.index).map(({ event }) => event);
};
