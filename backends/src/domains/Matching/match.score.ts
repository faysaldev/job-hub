import { countryOf } from "../../lib/countries";
import { skillKey } from "../../lib/skills";
import { YEARLY_PAY_FACTORS } from "../Jobs/job.lifecycle";
import type { IJob } from "../Jobs/job.model";
import type { ISeeker } from "../Seeker/seeker.model";

export type MatchJob = Pick<IJob, "skills" | "experienceLevel" | "location" | "locationType" | "country" |
  "salaryMin" | "salaryMax" | "salaryPeriod" | "salaryCurrency">;
export type MatchSeeker = Pick<ISeeker, "skills" | "experienceLevel" | "userLocation" | "jobType" | "preferences"> & { badges?: { skill: string }[] };
export type MatchPart = "skills" | "experience" | "location" | "salary";
export type Match = { score: number; parts: Partial<Record<MatchPart, number>>; matchedSkills: string[]; missingSkills: string[];
  /** Matched skills proven by a JobHub test. They break ties; they never change the score. */ verifiedSkills: string[] };

export const MATCH_WEIGHTS: Readonly<Record<MatchPart, number>> = Object.freeze({ skills: 50, experience: 20, location: 15, salary: 15 });
const JOB_LEVEL: Record<string, number> = { entry: 0, junior: 1, mid: 2, senior: 3, lead: 4 };
// "Entry level" on a profile covers both entry and junior jobs.
const SEEKER_LEVEL: Record<string, number> = { "entry-level": 0.5, "mid-level": 2, "senior-level": 3, expert: 4 };

/** Each part is 0-1, or undefined when either side has not said enough to compare. */
const experience = (job: MatchJob, seeker: MatchSeeker) => {
  const wanted = JOB_LEVEL[job.experienceLevel ?? ""], has = SEEKER_LEVEL[seeker.experienceLevel ?? ""];
  if (wanted === undefined || has === undefined) return undefined;
  const gap = wanted - has;
  if (gap <= -2) return 0.7; // Well above the level asked for: possible, but often not what they want.
  return gap <= 0.5 ? 1 : gap <= 1 ? 0.6 : gap <= 1.5 ? 0.4 : gap <= 2 ? 0.25 : 0;
};
const city = (place: string) => place.split(",")[0].trim().toLowerCase();
const location = (job: MatchJob, seeker: MatchSeeker) => {
  const places = [seeker.userLocation, ...(seeker.preferences?.locations || [])].filter((place): place is string => !!place?.trim());
  if (job.locationType === "remote") {
    // A country on a remote job is where the person must live.
    const homes = places.map(countryOf).filter(Boolean);
    return !job.country ? 1 : homes.length ? Number(homes.includes(job.country)) : undefined;
  }
  if (!job.location || !places.length) return undefined;
  const country = job.country || countryOf(job.location);
  const near = places.some((place) => city(place) === city(job.location)) ? 1 :
    seeker.preferences?.willingToRelocate ? 0.8 : country && places.some((place) => countryOf(place) === country) ? 0.5 : 0;
  // Someone who only wants remote work is a weak match for an office job, even in their own city.
  return seeker.jobType === "remote" ? Math.min(near, 0.3) : near;
};
const salary = (job: MatchJob, seeker: MatchSeeker) => {
  const { expectedSalaryMin: wanted, expectedSalaryCurrency: currency } = seeker.preferences || {};
  const top = Math.max(job.salaryMax || 0, job.salaryMin || 0) * (YEARLY_PAY_FACTORS[job.salaryPeriod || "yearly"] || 1);
  // Amounts in different currencies cannot be compared without exchange rates.
  if (!wanted || !top || (currency || "USD") !== (job.salaryCurrency || "USD")) return undefined;
  return top >= wanted ? 1 : top >= wanted * 0.9 ? 0.6 : top >= wanted * 0.75 ? 0.3 : 0;
};

/** A fixed formula, so the same profile and job always give the same score. Parts that cannot be compared are
 * left out and the rest are re-weighted. Without skills on both sides there is no score at all: the other
 * parts alone say too little. It orders lists; it never decides about a person. */
export const matchScore = (job: MatchJob, seeker: MatchSeeker): Match | null => {
  const has = new Set((seeker.skills || []).map(skillKey));
  const wanted = [...new Map((job.skills || []).map((skill) => [skillKey(skill), skill])).entries()];
  if (!wanted.length || !has.size) return null;
  const matchedSkills = wanted.filter(([key]) => has.has(key)).map(([, skill]) => skill);
  const missingSkills = wanted.filter(([key]) => !has.has(key)).map(([, skill]) => skill);
  const proven = new Set((seeker.badges || []).map((badge) => skillKey(badge.skill)));
  const verifiedSkills = matchedSkills.filter((skill) => proven.has(skillKey(skill)));
  const values: Record<MatchPart, number | undefined> = { skills: matchedSkills.length / wanted.length,
    experience: experience(job, seeker), location: location(job, seeker), salary: salary(job, seeker) };
  let total = 0, weights = 0;
  const parts: Match["parts"] = {};
  for (const [part, value] of Object.entries(values) as [MatchPart, number | undefined][]) {
    if (value === undefined) continue;
    total += value * MATCH_WEIGHTS[part];
    weights += MATCH_WEIGHTS[part];
    parts[part] = Math.round(value * 100);
  }
  return { score: Math.round((total / weights) * 100), parts, matchedSkills, missingSkills, verifiedSkills };
};
