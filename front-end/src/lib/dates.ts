/* Dates the way the pages say them: "Wednesday 6 January", "14:00", "yesterday". In the reader's own time zone. */
const words = (value: string | Date, options: Intl.DateTimeFormatOptions) => { const date = new Date(value); return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-GB", options).replace(",", ""); };

export const dayMonth = (value: string | Date, timeZone?: string) => words(value, { day: "numeric", month: "long", timeZone });
export const weekday = (value: string | Date, timeZone?: string) => words(value, { weekday: "long", timeZone });
export const fullDay = (value: string | Date, timeZone?: string) => words(value, { weekday: "long", day: "numeric", month: "long", timeZone });
export const clockTime = (value: string | Date) => { const date = new Date(value); return Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); };

/** Midnights between the two moments, so "yesterday" is a day on the calendar and not 24 hours. */
const daysBetween = (value: string | Date, now: number) => {
  const midnight = (time: Date) => Date.UTC(time.getFullYear(), time.getMonth(), time.getDate());
  return Math.round((midnight(new Date(now)) - midnight(new Date(value))) / 86_400_000);
};
/** Something that has happened: "today", "yesterday", "on Tuesday", "on 14 December", "on 3 May 2025". */
export const pastDay = (value: string | Date, now = Date.now()) => {
  const days = daysBetween(value, now);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : days < 7 ? `on ${weekday(value)}` : new Date(value).getFullYear() === new Date(now).getFullYear() ? `on ${dayMonth(value)}` : `on ${words(value, { day: "numeric", month: "long", year: "numeric" })}`;
};
/** The same for a column of dates: "Today, 09:12", "Yesterday", "Wednesday", "14 December". */
export const shortPast = (value: string | Date, now = Date.now()) => {
  const text = pastDay(value, now).replace(/^on /, "");
  return text === "today" ? `Today, ${clockTime(value)}` : text.charAt(0).toUpperCase() + text.slice(1);
};
/** The last day for something: "until today", "until tomorrow", "until Sunday", "until 14 January". */
export const untilDay = (value: string | Date, now = Date.now()) => {
  const days = -daysBetween(value, now);
  return days <= 0 ? "until today" : days === 1 ? "until tomorrow" : days < 7 ? `until ${weekday(value)}` : `until ${dayMonth(value)}`;
};
/** A day ahead: "Today", "Tomorrow", "Monday", "14 January". */
export const comingDay = (value: string | Date, now = Date.now()) => {
  const days = -daysBetween(value, now);
  return days === 0 ? "Today" : days === 1 ? "Tomorrow" : days > 1 && days < 7 ? weekday(value) : dayMonth(value);
};
/** Today, or some days later, the way a date field wants it. */
export const dayInput = (later = 0, now = new Date()) => { const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + later); return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`; };
export const beforeDay = (value: string | Date, now = Date.now()) => untilDay(value, now).replace("until", "before").replace("before today", "today").replace("before tomorrow", "by tomorrow");
export const greeting = (now = new Date()) => now.getHours() < 5 ? "Good evening" : now.getHours() < 12 ? "Good morning" : now.getHours() < 18 ? "Good afternoon" : "Good evening";
/** With the year, for something from long ago: "3 March 2026". */
export const longDay = (value: string | Date) => words(value, { day: "numeric", month: "long", year: "numeric" });
/** For a column of days: "Today", "Yesterday", "20 December", and "March 2025" for another year. */
export const shortDay = (value: string | Date, now = Date.now()) => { const days = daysBetween(value, now); return days === 0 ? "Today" : days === 1 ? "Yesterday" : new Date(value).getFullYear() === new Date(now).getFullYear() ? dayMonth(value) : monthYear(value); };
export const monthYear = (value: string | Date) => words(value, { month: "long", year: "numeric" });
