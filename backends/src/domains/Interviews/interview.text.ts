import type { IInterview } from "./interviews.model";

type Described = Pick<IInterview, "date" | "start_time" | "end_time"> & { timeZone?: string; type?: string; meet_link?: string };
export const slotText = ({ date, start_time, end_time, timeZone }: Pick<Described, "date" | "start_time" | "end_time" | "timeZone">) =>
  `${new Date(date).toISOString().slice(0, 10)}, ${start_time}\u2013${end_time} (${timeZone || "UTC"})`;
export const describeSlot = (interview: Described) => `When: ${slotText(interview)}\n` +
  `Type: ${interview.type || "video"}${interview.meet_link ? `\nLink: ${interview.meet_link}` : ""}`;

const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");
const escaped = (text: string) => text.replace(/[\u0000-\u0008\u000b-\u001f]/g, "").replace(/\\/g, "\\\\").replace(/([;,])/g, "\\$1").replace(/\n/g, "\\n");
/** Lines may hold 75 bytes (RFC 5545); longer ones continue on the next line after a space. */
const fold = (line: string) => {
  const lines: string[] = [];
  let current = "", size = 0;
  for (const character of line) {
    const bytes = Buffer.byteLength(character);
    if (size + bytes > 74) { lines.push(current); current = " "; size = 1; }
    current += character; size += bytes;
  }
  return [...lines, current].join("\r\n");
};
/** One interview as a calendar file. The same UID and a rising SEQUENCE make a calendar app update the entry it has. */
export const calendarFile = (interview: { id: string; startAt: Date; endAt: Date; title: string; details: string; link?: string;
  sequence: number; cancelled: boolean; updatedAt: Date }) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//JobHub//Interviews//EN", "CALSCALE:GREGORIAN",
  "METHOD:PUBLISH", "BEGIN:VEVENT", `UID:interview-${interview.id}@jobhub`, `DTSTAMP:${stamp(interview.updatedAt)}`, `SEQUENCE:${interview.sequence}`,
  `DTSTART:${stamp(interview.startAt)}`, `DTEND:${stamp(interview.endAt)}`, `SUMMARY:${escaped(interview.title)}`, `DESCRIPTION:${escaped(interview.details)}`,
  ...(interview.link ? [`URL:${interview.link.replace(/[\r\n]/g, "")}`, `LOCATION:${escaped(interview.link)}`] : []),
  `STATUS:${interview.cancelled ? "CANCELLED" : "CONFIRMED"}`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Interview", "TRIGGER:-PT30M", "END:VALARM",
  "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n");
