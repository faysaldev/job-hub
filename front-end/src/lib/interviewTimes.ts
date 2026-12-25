export const localZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
/** Keeps the order it is given; days are the viewer's own, not the interviewer's. */
export const groupByDay = <T extends { startAt: string }>(slots: T[], timeZone?: string, locale?: string) => {
  const days: Array<{ day: string; slots: T[] }> = [];
  for (const slot of slots) {
    const day = new Date(slot.startAt).toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric", timeZone });
    if (days[days.length - 1]?.day !== day) days.push({ day, slots: [] });
    days[days.length - 1].slots.push(slot);
  }
  return days;
};
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
/** How many separate interviews fit, so the recruiter sees the effect while typing. */
export const countSlots = (windows: Array<{ date: string; start_time: string; end_time: string }>, duration: number) =>
  windows.reduce((sum, row) => sum + (row.date && row.start_time && row.end_time ? Math.max(0, Math.floor((minutes(row.end_time) - minutes(row.start_time)) / duration)) : 0), 0);
/** Interviews without an exact end count until the day after. */
export const hasEnded = ({ endAt, startAt, date }: { endAt?: string; startAt?: string; date: string }, now = Date.now()) =>
  (endAt ? Date.parse(endAt) : startAt ? Date.parse(startAt) + 3600_000 : Date.parse(date) + 86400_000) < now;
