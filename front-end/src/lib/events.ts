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
/** The day and time on a clock in that zone, for the fields of a form: { day: "2027-01-14", time: "14:00" }. */
export const wallTime = (at: string | number | Date, timeZone: string) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(at)).map(({ type, value }) => [type, value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
};
/** The moment when a clock in that zone shows this day and time. The second look is for days on which the clocks change. */
export const momentAt = (day: string, time: string, timeZone: string, later = 0) => {
  const wall = Date.parse(`${day}T${time}:00Z`) + later * 86_400_000;
  const shift = (at: number) => { const shown = wallTime(at, timeZone); return Date.parse(`${shown.day}T${shown.time}:00Z`) - at; };
  return new Date(wall - shift(wall - shift(wall))).toISOString();
};
/** "Thursday, 14:00 to 17:00", beside a tile that already shows the date. An event over several days names its last day too. */
export const dayAndTime = (startsAt: string, endsAt: string, timeZone?: string, locale?: string) => {
  const start = new Date(startsAt), end = new Date(endsAt), clock = (value: Date) => value.toLocaleTimeString(locale, { timeStyle: "short", timeZone }), date = (value: Date, options: Intl.DateTimeFormatOptions) => value.toLocaleDateString(locale, { ...options, timeZone });
  const sameDay = date(start, { dateStyle: "short" }) === date(end, { dateStyle: "short" });
  return `${date(start, { weekday: "long" })}, ${clock(start)} to ${sameDay ? "" : `${date(end, { weekday: "long", day: "numeric", month: "long" })}, `}${clock(end)}`;
};
/** "2 h 14 min", rounded up so it never says 0 while there is time left. */
export const timeLeft = (until: string, now = Date.now()) => {
  const minutes = Math.max(0, Math.ceil((Date.parse(until) - now) / 60_000)), days = Math.floor(minutes / 1440), hours = Math.floor(minutes / 60) % 24;
  return days ? `${days} ${days === 1 ? "day" : "days"} ${hours} h` : hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
};
