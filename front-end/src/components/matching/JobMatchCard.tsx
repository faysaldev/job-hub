"use client";
import Link from "next/link";
import { Target } from "lucide-react";
import { Card } from "@/src/components/ui/card";
import { useAuth } from "@/src/hooks/useAuth";
import { matchLevel, partLevel, PART_LABELS, type MatchPart } from "@/src/lib/match";
import { useGetJobMatchesQuery } from "@/src/redux/features/matching/matchingApi";
import { MatchSkills } from "./MatchBadge";

/** Shown to signed-in seekers only; the score compares the job with their own profile. */
export default function JobMatchCard({ jobId }: { jobId: string }) {
  const { user, isAuthenticated } = useAuth();
  const { data } = useGetJobMatchesQuery([jobId], { skip: !isAuthenticated || user?.role !== "seeker", refetchOnMountOrArgChange: true });
  const match = data?.matches[jobId];
  if (!data || (!match && !data.needsSkills)) return null;
  return <Card className="jd-card gap-0 rounded-3xl border border-[#163B5C]/10 bg-white p-6 shadow-sm">
    <h3 className="flex items-center gap-2 text-lg font-black text-[#163B5C]"><Target className="h-5 w-5" /> How you match</h3>
    {!match ? <p className="mt-3 text-sm text-[#516C83]"><Link href="/job-seeker/profile" className="font-bold text-[#163B5C] underline underline-offset-4">Add your skills</Link> to see how well this job fits you.</p> : <>
      <p className="mt-3 flex items-baseline gap-2 text-[#163B5C]"><span className="text-3xl font-black">{match.score}%</span><span className="text-sm font-semibold text-[#516C83]">{matchLevel(match.score)}</span></p>
      <dl className="my-4 space-y-1.5 border-y border-slate-100 py-4 text-sm">{(Object.entries(match.parts) as [MatchPart, number][]).map(([part, value]) =>
        <div key={part} className="flex justify-between gap-3"><dt className="text-[#516C83]">{PART_LABELS[part]}</dt><dd className="font-semibold text-[#163B5C]">
          {part === "skills" ? `${match.matchedSkills.length} of ${match.matchedSkills.length + match.missingSkills.length}` : partLevel(value)}</dd></div>)}</dl>
      <MatchSkills match={match} />
      <p className="mt-4 text-xs leading-5 text-[#516C83]">A guide based on your profile. You can apply whatever the score is.</p>
    </>}
  </Card>;
}
