import { cn } from "@/lib/utils";
import { STAGE_STEPS } from "@/src/components/common/StageLine";

const TINTS = ["bg-brand-100", "bg-brand-200", "bg-brand-300", "bg-brand-400", "bg-brand text-white"];
/** The five steps in the words everyone sees. "Read" holds the two stages teams keep apart. */
export const STAGE_GROUPS: string[][] = [["applied"], ["under_review", "shortlisted"], ["interview"], ["offer"], ["hired"]];
export const groupOf = (status?: string) => STAGE_GROUPS.findIndex((group) => group.includes(status || ""));

/** How many people stand at each step of one job. */
export default function StageCounts({ stages }: { stages: Record<string, number> }) {
  return <ul aria-label="People at each step" className="grid w-full grid-cols-5 gap-0.75 overflow-hidden rounded-xl">{STAGE_GROUPS.map((group, index) =>
    <li key={STAGE_STEPS[index]} className={cn("flex min-w-0 flex-col items-center px-1 py-2 text-ink", TINTS[index])}><span className="text-lg leading-snug font-bold tabular-nums">{group.reduce((sum, stage) => sum + (stages[stage] || 0), 0)}</span><span className="text-xs font-medium">{STAGE_STEPS[index]}</span></li>)}</ul>;
}
