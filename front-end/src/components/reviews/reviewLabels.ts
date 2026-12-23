import type { ScoreName } from "@/src/redux/features/reviews/reviewsApi";
export const SCORE_LABELS: Record<ScoreName, string> = { culture: "Culture", pay: "Pay and benefits", balance: "Work-life balance", management: "Management", growth: "Career growth" };
export const EXPERIENCE_LABELS = { positive: "Positive", neutral: "Neutral", negative: "Negative" } as const;
export const OUTCOME_LABELS = { offer: "Got an offer", no_offer: "No offer", withdrew: "Withdrew", waiting: "Waiting to hear" } as const;
export const DIFFICULTY_LABELS = ["Very easy", "Easy", "Average", "Hard", "Very hard"] as const;
export const monthLabel = (month: string) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
