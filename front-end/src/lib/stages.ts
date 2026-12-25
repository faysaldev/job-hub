import type { ApplicationStage } from "@/src/redux/features/hiring/hiringApi";

/** The names both sides see for a stage, in the order an application moves through them. */
export const STAGES: Array<{ value: ApplicationStage; label: string; badge: "secondary" | "brand" | "success" | "destructive" }> = [
  { value: "applied", label: "Applied", badge: "secondary" }, { value: "under_review", label: "In review", badge: "secondary" },
  { value: "shortlisted", label: "Shortlisted", badge: "brand" }, { value: "interview", label: "Interview", badge: "brand" },
  { value: "offer", label: "Offer", badge: "brand" }, { value: "hired", label: "Hired", badge: "success" }, { value: "rejected", label: "Not selected", badge: "destructive" }];
export const stageOf = (value?: string) => STAGES.find((stage) => stage.value === value) ?? { value: "applied" as const, label: (value || "Applied").replace(/_/g, " "), badge: "secondary" as const };

export interface DayCount { day: string; count: number }
/** Adds the days without any, so a quiet week looks like a quiet week. */
export const fillDays = (rows: DayCount[], lastDay: string, days: number): DayCount[] => {
  const counts = new Map(rows.map((row) => [row.day, row.count])), end = Date.parse(`${lastDay.slice(0, 10)}T00:00:00Z`);
  return Array.from({ length: days }, (_, index) => { const day = new Date(end - (days - 1 - index) * 86400_000).toISOString().slice(0, 10); return { day, count: counts.get(day) || 0 }; });
};
/** "1 new applicant", "3 new applicants". */
export const counted = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
