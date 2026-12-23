import { BadgeCheck } from "lucide-react";
import { matchLevel, type Match } from "@/src/lib/match";

const tone = (score: number) => score >= 80 ? "border-emerald-200 bg-emerald-50 text-emerald-800" :
  score >= 60 ? "border-blue-200 bg-blue-50 text-blue-800" : "border-slate-200 bg-slate-50 text-slate-700";
export default function MatchBadge({ match, className = "" }: { match: Match; className?: string }) {
  return <span title={matchLevel(match.score)} className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-bold ${tone(match.score)} ${className}`}>
    {match.score}% match</span>;
}

/** `missingLabel` differs by reader: a seeker sees what to learn, a recruiter what to ask about. */
export function MatchSkills({ match, missingLabel = "Not on your profile" }: { match: Match; missingLabel?: string }) {
  const row = (label: string, skills: string[], style: string) => skills.length > 0 && <div>
    <dt className="text-xs font-semibold text-slate-600">{label}</dt>
    <dd className="mt-1.5 flex flex-wrap gap-1.5">{skills.map((skill) => <span key={skill} className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}>{match.verifiedSkills?.includes(skill) && <BadgeCheck size={13} className="mr-1 inline" aria-label="Verified by test" />}{skill}</span>)}</dd>
  </div>;
  return <dl className="space-y-3">
    {row("Matching skills", match.matchedSkills, "border-emerald-200 bg-emerald-50 text-emerald-800")}
    {row(missingLabel, match.missingSkills, "border-dashed border-slate-300 bg-white text-slate-600")}
  </dl>;
}
