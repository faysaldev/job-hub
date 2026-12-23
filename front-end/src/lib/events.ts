import type { ChatMessage } from "@/src/redux/features/events/eventsApi";
/** Joins pages and live messages. A message can arrive twice (the reply to sending it, and the live copy); knowing it is your own survives either order. */
export const mergeMessages = (current: ChatMessage[], incoming: ChatMessage[], removed: ReadonlySet<string> = new Set()) => {
  const byId = new Map(current.map((message) => [message._id, message]));
  for (const message of incoming) byId.set(message._id, { ...message, mine: message.mine || byId.get(message._id)?.mine });
  return [...byId.values()].filter((message) => !removed.has(message._id)).sort((a, b) => a._id < b._id ? -1 : 1);
};
export const eventTime = (startsAt: string, endsAt: string, timeZone?: string, locale?: string) => {
  const start = new Date(startsAt), end = new Date(endsAt), date = { dateStyle: "medium", timeZone } as const, time = { timeStyle: "short", timeZone } as const;
  const days = [start, end].map((value) => value.toLocaleDateString(locale, date));
  return days[0] === days[1] ? `${days[0]}, ${start.toLocaleTimeString(locale, time)} – ${end.toLocaleTimeString(locale, time)}` : `${days[0]}, ${start.toLocaleTimeString(locale, time)} – ${days[1]}, ${end.toLocaleTimeString(locale, time)}`;
};
/** For a date and time field, which works in the reader's own time zone. */
export const fieldTime = (iso?: string) => { if (!iso) return ""; const value = new Date(iso); return new Date(value.getTime() - value.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };
