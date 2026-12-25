/** "about 3 days": a usual waiting time, rounded so it does not look more exact than it is. */
export const waitingTime = (hours: number) => {
  if (hours < 24) return hours <= 1 ? "about an hour" : `about ${hours} hours`;
  const days = Math.round(hours / 24);
  if (days < 14) return `about ${days} ${days === 1 ? "day" : "days"}`;
  return `about ${Math.round(days / 7)} weeks`;
};
export const FUNDING_STAGES = { bootstrapped: "Bootstrapped", "pre-seed": "Pre-seed", seed: "Seed", "series-a": "Series A", "series-b": "Series B",
  "series-c": "Series C", later: "Later stage" } as const;
export type FundingStage = keyof typeof FUNDING_STAGES;
export interface StartupProfile { stage?: FundingStage; totalRaised?: number; foundedYear?: number; teamSize?: number; investors?: string[];
  equityMin?: number; equityMax?: number; equityNote?: string }
export const dollars = (amount: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }).format(amount);
export const equityRange = ({ equityMin: min, equityMax: max }: Pick<StartupProfile, "equityMin" | "equityMax">) =>
  min !== undefined && max !== undefined ? (min === max ? `${min}%` : `${min}% – ${max}%`) : max !== undefined ? `Up to ${max}%` : min !== undefined ? `From ${min}%` : null;
/** Form fields are text; empty ones are left out rather than sent as 0. */
export const startupFromForm = (form: Record<string, string>): StartupProfile => {
  const number = (name: string) => form[name]?.trim() ? Number(form[name]) : undefined;
  const investors = (form.investors || "").split(",").map((name) => name.trim()).filter(Boolean);
  const value: StartupProfile = { stage: (form.stage || undefined) as FundingStage | undefined, totalRaised: number("totalRaised"), foundedYear: number("foundedYear"), teamSize: number("teamSize"),
    investors: investors.length ? investors : undefined, equityMin: number("equityMin"), equityMax: number("equityMax"), equityNote: form.equityNote?.trim() || undefined };
  return JSON.parse(JSON.stringify(value)) as StartupProfile;
};
