"use client";
import type { DayCount } from "@/src/lib/stages";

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

/** The same as a filled line, for a page where the time is the main thing. Point at a day for its number. */
export function DayArea({ rows, label }: { rows: DayCount[]; label: string }) {
  const most = Math.max(2, ...rows.map((row) => row.count)), top = most % 2 ? most + 1 : most, last = Math.max(1, rows.length - 1);
  const points = rows.map((row, index) => `${(index / last * 100).toFixed(2)} ${(100 - row.count / top * 100).toFixed(2)}`), end = rows.at(-1), marks = [0, Math.round(last / 3), Math.round(last * 2 / 3), last];
  return <figure className="relative">
    <div aria-hidden="true" className="flex gap-2.5"><div className="flex h-37 w-5 shrink-0 -translate-y-1.5 flex-col justify-between text-right text-xs leading-3 text-ink-soft tabular-nums"><span>{top}</span><span>{top / 2}</span><span className="translate-y-3">0</span></div>
      <div className="min-w-0 flex-1"><div className="relative h-37 border-b border-line"><span className="absolute inset-x-0 top-0 border-t border-line" /><span className="absolute inset-x-0 top-1/2 border-t border-line" />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible"><path d={`M${points.join("L")}L100 100L0 100Z`} className="fill-brand-100" /><path d={`M${points.join("L")}`} fill="none" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-brand" /></svg>
        {end && <span className="absolute right-0 size-3 translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white bg-brand" style={{ bottom: `${end.count / top * 100}%` }} />}
        <div className="absolute inset-0 flex">{rows.map((row, index) => <div key={row.day} className="group relative h-full flex-1"><span className="absolute inset-y-0 left-1/2 hidden w-px bg-gray-400 group-hover:block" /><span className={`pointer-events-none absolute top-0 z-10 hidden rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg group-hover:block ${index < rows.length / 2 ? "left-full" : "right-full"}`}>{dayName(row.day)}: <strong className="font-semibold">{row.count}</strong></span></div>)}</div></div>
        <div className="mt-2 flex justify-between text-xs text-ink-soft">{marks.map((index) => <span key={index}>{rows[index] && dayName(rows[index].day)}</span>)}</div></div></div>
    <div className="sr-only"><table><caption>{label}</caption><thead><tr><th scope="col">Day</th><th scope="col">Count</th></tr></thead><tbody>{rows.map((row) => <tr key={row.day}><th scope="row">{dayName(row.day)}</th><td>{row.count}</td></tr>)}</tbody></table></div>
  </figure>;
}
