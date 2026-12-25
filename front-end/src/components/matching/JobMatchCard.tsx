"use client";
import Link from "next/link";
import { Panel, textLink } from "@/src/components/public/blocks";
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
  return <Panel title="How you match">
    {!match ? <p className="text-sm text-ink-soft"><Link href="/job-seeker/profile" className={textLink}>Add your skills</Link> to see how well this job fits you.</p> : <>
      <p className="flex items-baseline gap-2 text-ink"><span className="text-3xl font-bold tracking-[-.02em]">{match.score}%</span><span className="text-sm font-semibold text-ink-soft">{matchLevel(match.score)}</span></p>
      <dl className="space-y-2.5 text-sm">{(Object.entries(match.parts) as [MatchPart, number][]).map(([part, value]) =>
        <div key={part} className="flex justify-between gap-3"><dt className="text-ink-soft">{PART_LABELS[part]}</dt><dd className="font-bold text-ink">
          {part === "skills" ? `${match.matchedSkills.length} of ${match.matchedSkills.length + match.missingSkills.length}` : partLevel(value)}</dd></div>)}</dl>
      <MatchSkills match={match} />
      <p className="text-note text-ink-soft">A guide based on your profile. You can apply whatever the score is.</p>
    </>}
  </Panel>;
}
