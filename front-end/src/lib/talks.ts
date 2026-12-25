/** The words for an interview, the same wherever a hiring team sees one. */
export type TalkRound = "first" | "second" | "final";
export const ROUND_WORDS: Record<TalkRound, string> = { first: "First talk", second: "Second talk", final: "Final talk" };
export const WAY_WORDS: Record<string, string> = { video: "video", audio: "phone", "in-person": "in person" };
export const talkText = ({ round, type }: { round?: string; type?: string }) => `${ROUND_WORDS[round as TalkRound] || "Interview"}${type && WAY_WORDS[type] ? `, ${WAY_WORDS[type]}` : ""}`;
export const safeLink = (value?: string) => value && /^https?:\/\//i.test(value) ? value : undefined;
