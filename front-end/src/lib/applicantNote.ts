/** The two short lines on an applicant's card: when something happened, and what the team should know now. */
import type { ATSApplication } from "@/src/redux/features/hiring/hiringApi";

type Words = Record<"shortPast" | "pastDay" | "comingDay" | "clockTime" | "untilDay", (value: string) => string> & { talk: (row: { round?: string; type?: string }) => string };
export type NoteTone = "plain" | "brand" | "ok" | "warn";
export interface CardNote { when: string; text?: string; tone?: NoteTone }
export const applicantNote = (row: ATSApplication, say: Words, me?: string, now = Date.now()): CardNote => {
  const flagged: Omit<CardNote, "when"> = row.screeningFlagged ? { text: "One answer does not fit", tone: "warn" } : {}, applied = say.shortPast(row.createdAt), day = (value: string) => say.pastDay(value).replace(/^on /, "");
  if (row.status === "offer" && row.offer) {
    const when = row.offer.sentAt ? `Sent ${day(row.offer.sentAt)}` : applied;
    if (row.offer.status === "accepted") return { when, text: "Said yes to the offer", tone: "ok" };
    if (row.offer.status === "declined") return { when, text: "Said no to the offer", tone: "warn" };
    return row.canSendOffer ? { when, text: "The offer ended without an answer", tone: "warn" } : { when, text: `Answer ${say.untilDay(row.offer.expiresAt)}` };
  }
  if (row.status === "interview") {
    const { interview, times } = row, start = interview && (interview.startAt || interview.date), end = interview && Date.parse(interview.endAt || interview.startAt || interview.date);
    if (interview && start && end! > now && interview.status === "scheduled") return { when: say.talk({ round: interview.round }), text: `${say.comingDay(start)} at ${say.clockTime(start)}`, tone: "brand" };
    if (times?.count) return { when: `Applied ${day(row.createdAt)}`, text: `${times.count} ${times.count === 1 ? "time" : "times"} sent`, tone: "brand" };
    if (interview && start) return { when: `Held ${day(start)}`, ...(interview.rated ? { text: "Rated" } : { text: interview.interviewer === me ? "Waiting for your rating" : "Waiting for a rating", tone: "warn" as const }) };
    return { when: applied, text: "No talk planned yet" };
  }
  const test = row.tests?.at(-1);
  if (test && ["under_review", "shortlisted"].includes(row.status)) return { when: applied, ...(test.status === "submitted" ? test.passed ? { text: "Test passed", tone: "ok" as const } : { text: "Test not passed", tone: "warn" as const } : test.status === "expired" ? { text: "Test not done in time", tone: "warn" as const } : { text: "Test sent, not done" }) };
  return { when: applied, ...(["hired", "rejected"].includes(row.status) ? {} : flagged), ...(row.status === "shortlisted" && !flagged.text ? { text: "On the shortlist", tone: "brand" as const } : {}) };
};
