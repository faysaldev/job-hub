import type { BillingPlan, PlanLimits } from "@/src/redux/features/billing/billingApi";

/** The API uses a very large number for "no limit". */
export const limitText = (value: number) => value >= 100000 ? "Unlimited" : value.toLocaleString("en-US");
export const planPrice = ({ priceCents }: Pick<BillingPlan, "priceCents">) => priceCents === null ? "Custom" :
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: priceCents % 100 ? 2 : 0 }).format(priceCents / 100);
/** Cheapest first; a price on request comes last. */
export const sortedPlans = <T extends Pick<BillingPlan, "priceCents">>(plans: T[]) => [...plans].sort((a, b) => (a.priceCents ?? Infinity) - (b.priceCents ?? Infinity));
const LINES: Array<[keyof PlanLimits, string, string]> = [["activeJobs", "open job", "open jobs"], ["teamSeats", "person in the team", "people in the team"],
  ["suggestedCandidates", "suggested candidate per job", "suggested candidates per job"], ["skillTests", "skill test a month", "skill tests a month"],
  ["talentOffers", "offer to talk a month", "offers to talk a month"], ["eventBooths", "event booth a month", "event booths a month"],
  ["monthlyCredits", "week of promotion for a job each month", "weeks of promotion for a job each month"]];
export const planPoints = ({ limits, features }: Pick<BillingPlan, "limits" | "features">) => [
  // A plan may already describe its promotion credits in its own words.
  ...LINES.filter(([key]) => limits[key] && !(key === "monthlyCredits" && features.some((feature) => /credit/i.test(feature)))).map(([key, one, many]) => `${limitText(limits[key]!)} ${limits[key] === 1 ? one : many}`), ...features];
