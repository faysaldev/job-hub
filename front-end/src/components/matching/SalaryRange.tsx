import { formatJobSalary } from "@/src/lib/jobPresentation";
import type { PaySummary } from "@/src/redux/features/matching/matchingApi";

export const yearly = (amount: number, currency: string) => formatJobSalary(amount, amount, null, true, currency).split(" – ")[0];
/** One scale for bars that stand together: a little room on both sides of the lowest and highest pay. */
export const payScale = (rows: PaySummary[]) => {
  const low = Math.min(...rows.map((row) => row.low)), high = Math.max(...rows.map((row) => row.high)), room = Math.max((high - low) * 0.35, high * 0.05);
  return { min: Math.max(0, low - room), max: high + room };
};
/** The middle half of advertised pay on a line, with a mark at the middle. `bare` leaves out the amounts below it. */
export default function SalaryRange({ pay, currency, min = 0, max, bare }: { pay: PaySummary; currency: string; min?: number; max: number; bare?: boolean }) {
  const at = (value: number) => Math.min(100, Math.max(0, ((value - min) / (max - min || 1)) * 100)), low = at(pay.low), high = at(pay.high);
  return <div>
    <p className="sr-only">Half of these jobs pay {yearly(pay.low, currency)} to {yearly(pay.high, currency)} a year. The middle is {yearly(pay.median, currency)}.</p>
    <div className="relative h-5.5" aria-hidden="true">
      <span className="absolute inset-x-0 top-1.75 h-2 rounded-full bg-gray-100" />
      <span className="absolute top-1.75 h-2 min-w-1 bg-brand-300" style={{ left: `${low}%`, width: `${high - low}%` }} />
      <span className="absolute top-0 -ml-0.5 h-full w-1 rounded-xs bg-ink" style={{ left: `${at(pay.median)}%` }} />
    </div>
    {!bare && <div aria-hidden="true" className="relative h-5 text-note leading-5 whitespace-nowrap text-ink-soft">{high - low < 22 ? <span className="absolute -translate-x-1/2" style={{ left: `${(low + high) / 2}%` }}>{yearly(pay.low, currency)} to {yearly(pay.high, currency)}</span>
      : <><span className="absolute -translate-x-2/5" style={{ left: `${low}%` }}>{yearly(pay.low, currency)}</span><span className="absolute -translate-x-1/3" style={{ left: `${high}%` }}>{yearly(pay.high, currency)}</span></>}</div>}
  </div>;
}
/** The levels of a job below each other, on the same scale. */
export const LEVEL_NAMES: Record<string, string> = { entry: "Entry level", junior: "Junior", mid: "Mid level", senior: "Senior level", lead: "Lead" };
export function PayLevels({ levels, currency, scale }: { levels: Array<PaySummary & { level: string }>; currency: string; scale: { min: number; max: number } }) {
  return <dl className="divide-y divide-line *:py-3">{levels.map((row) => <div key={row.level} className="grid grid-cols-[96px_1fr_56px] items-center gap-3.5"><dt className="text-note text-ink">{LEVEL_NAMES[row.level] ?? row.level}</dt>
    <dd className="contents"><SalaryRange bare pay={row} currency={currency} {...scale} /><span className="text-right text-sm font-bold text-ink">{yearly(row.median, currency)}</span></dd></div>)}</dl>;
}
