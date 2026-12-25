import { cn } from "@/lib/utils";

/** The steps every application goes through, in the words both sides see. */
export const STAGE_STEPS = ["Applied", "Read", "Interview", "Offer", "Hired"];

/** The one drawing all roles share: where something stands on its way. `at` counts from 0. */
export default function StageLine({ at, steps = STAGE_STEPS, stopped = false, bare = false }: { at: number; steps?: string[]; stopped?: boolean; bare?: boolean }) {
  const done = stopped ? "bg-gray-400" : "bg-brand", edge = stopped ? "border-gray-400" : "border-brand";
  return (
    <div role="img" aria-label={bare ? undefined : `${stopped ? "Stopped at" : "Now at"} ${steps[at]}, step ${at + 1} of ${steps.length}`} aria-hidden={bare || undefined}
      className="grid w-full" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(min-content, 1fr))` }}>
      {steps.map((step, index) => (
        <div key={step} className="relative flex flex-col gap-2 pt-0.5 not-last:pr-1.5">
          {index < steps.length - 1 && <span className={cn("absolute top-2.25 -right-2.25 left-2.25 h-1", index < at ? done : "bg-line")} />}
          <span className={cn("relative size-4.5 rounded-full", index < at ? done : index === at ? cn("border-5 bg-white", edge) : "border-3 border-line bg-white")} />
          {!bare && <span className={cn("text-label", index === at ? "font-bold text-ink" : "font-medium text-ink-soft")}>{step}</span>}
        </div>))}
    </div>
  );
}
