import { formatJobSalary } from "@/src/lib/jobPresentation";
import type { PaySummary } from "@/src/redux/features/matching/matchingApi";

export const yearly = (amount: number, currency: string) => formatJobSalary(amount, amount, null, true, currency).split(" – ")[0];
/** The middle half of advertised pay as a bar, on a scale shared by every bar beside it. `mark` is one job's own pay. */
export default function SalaryRange({ pay, currency, max, mark }: { pay: PaySummary; currency: string; max: number; mark?: number }) {
  const at = (value: number) => `${Math.min(100, Math.max(0, (value / max) * 100))}%`;
  return <div>
    <div className="relative h-3 rounded-full bg-[#E1E8EF]" aria-hidden="true">
      <div className="absolute inset-y-0 min-w-1 rounded-full bg-[#7fa3bd]" style={{ left: at(pay.low), width: `${Math.max(0, ((pay.high - pay.low) / max) * 100)}%` }} />
      <div className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded bg-[#163B5C]" style={{ left: at(pay.median) }} />
      {mark !== undefined && <div className="absolute -inset-y-1.5 w-1.5 -translate-x-1/2 rounded border-2 border-white bg-amber-500 shadow" style={{ left: at(mark) }} />}
    </div>
    <p className="mt-2 text-xs text-[#516C83]">Half of these jobs pay {yearly(pay.low, currency)} to {yearly(pay.high, currency)} a year</p>
  </div>;
}
