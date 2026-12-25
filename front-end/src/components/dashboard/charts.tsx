"use client";
import { stageOf, STAGES, type DayCount } from "@/src/lib/stages";

const dayName = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });

/** New items for each day or week. Point at a bar for its number; screen readers get a table. */
export function TimeBars({ rows, label, weekly = false }: { rows: DayCount[]; label: string; weekly?: boolean }) {
  const most = Math.max(1, ...rows.map((row) => row.count)), name = (day: string) => `${weekly ? "Week of " : ""}${dayName(day)}`;
  return (
    <figure className="relative">
      <div aria-hidden="true">
        <div className="flex gap-2"><div className="flex h-36 w-5 shrink-0 flex-col justify-between text-right text-xs leading-none text-ink-soft tabular-nums"><span>{most}</span><span>0</span></div>
          <div className="flex h-36 min-w-0 flex-1 items-end gap-0.5 border-b border-line-strong">
            {rows.map((row, index) => (
              <div key={row.day} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
                <span className={`w-full max-w-6 rounded-t-sm bg-brand transition-opacity group-hover:opacity-75 ${row.count ? "min-h-1" : ""}`} style={{ height: `${row.count / most * 100}%` }} />
                <span className={`pointer-events-none absolute top-0 z-10 hidden whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white shadow-lg group-hover:block ${index < rows.length / 3 ? "left-0" : index > rows.length * 2 / 3 ? "right-0" : ""}`}>{name(row.day)}: <strong className="font-semibold">{row.count}</strong></span>
              </div>))}
          </div></div>
        <div className="mt-2 flex justify-between pl-7 text-xs text-ink-soft"><span>{rows[0] && dayName(rows[0].day)}</span><span>{rows.length > 0 && (weekly ? "This week" : "Today")}</span></div>
      </div>
      <div className="sr-only"><table><caption>{label}</caption><thead><tr><th scope="col">{weekly ? "Week" : "Day"}</th><th scope="col">Count</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.day}><th scope="row">{name(row.day)}</th><td>{row.count}</td></tr>)}</tbody></table></div>
    </figure>
  );
}

/** How many applications are in each stage now. */
export function StageBars({ rows }: { rows: Array<{ stage: string; count: number }> }) {
  const counts = new Map(rows.map((row) => [row.stage, row.count])), most = Math.max(1, ...rows.map((row) => row.count));
  const known = STAGES.map((stage) => stage.value as string), shown = [...known, ...rows.map((row) => row.stage).filter((stage) => !known.includes(stage))];
  return (
    <dl className="space-y-3">{shown.map((stage) => { const count = counts.get(stage) || 0; return (
      <div key={stage} className="grid grid-cols-[6.5rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm"><dt className="text-ink-soft">{stageOf(stage).label}</dt>
        <dd aria-hidden="true" className="h-2.5"><span className="block h-full rounded-r-sm bg-brand" style={{ width: count ? `max(${count / most * 100}%, 4px)` : 0 }} /></dd>
        <dd className="text-right font-semibold text-ink tabular-nums">{count}</dd></div>); })}</dl>
  );
}
