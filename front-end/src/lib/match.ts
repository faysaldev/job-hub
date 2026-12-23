export type MatchPart = "skills" | "experience" | "location" | "salary";
export interface Match { score: number; parts: Partial<Record<MatchPart, number>>; matchedSkills: string[]; missingSkills: string[]; /** Matching skills the person has passed a test in. */ verifiedSkills?: string[] }

export const matchLevel = (score: number) => score >= 80 ? "Strong match" : score >= 60 ? "Good match" : score >= 40 ? "Partial match" : "Low match";
export const partLevel = (value: number) => value >= 80 ? "Fits" : value >= 40 ? "Partly fits" : "Does not fit";
export const PART_LABELS: Record<MatchPart, string> = { skills: "Skills", experience: "Experience level", location: "Location", salary: "Expected pay" };

const YEARLY: Record<string, number> = { hourly: 2080, daily: 260, weekly: 52, monthly: 12, yearly: 1 };
/** Middle of a job's pay range as a yearly amount, the same way salary insights count it. Null when no pay is given. */
export const yearlyPay = (min?: number | null, max?: number | null, period?: string | null) => {
  const low = Number(min) || 0, high = Number(max) || 0;
  return high > 0 ? (low > 0 ? (low + high) / 2 : high) * (YEARLY[period || "yearly"] || 1) : null;
};
