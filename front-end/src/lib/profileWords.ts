/** The words for what a profile stores, the same on the profile, its form and the candidate pages. */
export const LEVEL_WORDS: Record<string, string> = { "entry-level": "Entry level", "mid-level": "Mid level", "senior-level": "Senior level", expert: "Expert" };
export const START_WORDS: Record<string, string> = { immediately: "Right away", "1-week": "In 1 week", "2-weeks": "In 2 weeks", "1-month": "In 1 month" };
export const PLACE_WORDS: Record<string, string> = { remote: "Remote", hybrid: "Hybrid", onsite: "On site" };
export const canStart = (value?: string) => value && START_WORDS[value] ? `Can start ${START_WORDS[value].toLowerCase()}` : "";
/** Work history keeps "Present" for a job someone still has, and older profiles hold dates written by hand. */
export const workDate = (value?: string) => !value || value === "Present" ? "now" : Number.isNaN(Date.parse(value)) ? value : new Date(value).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
