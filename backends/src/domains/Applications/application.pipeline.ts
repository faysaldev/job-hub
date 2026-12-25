/** Canonical ATS lifecycle. Keep the allowed actions with the server, not in UI guesses. */
export const APPLICATION_TRANSITIONS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  applied: ["under_review", "shortlisted", "rejected"],
  under_review: ["shortlisted", "interview", "hired", "rejected"],
  shortlisted: ["interview", "hired", "rejected"],
  interview: ["shortlisted", "hired", "rejected"],
  offer: ["hired", "rejected"],
  rejected: ["under_review"], // Someone may be brought back.
  hired: [],
});

/** An unanswered offer past its deadline is expired, whether or not the scheduler has marked it yet. */
export const effectiveOfferStatus = (offer?: { status?: string | null; expiresAt?: Date | null } | null, now = new Date()) =>
  offer?.status === "sent" && offer.expiresAt && offer.expiresAt.getTime() <= now.getTime() ? "expired" : offer?.status ?? undefined;

export const allowedATSStages = (status: string, offerStatus?: string) => {
  // A lapsed offer must not trap the candidate: they can go back to interviews or get a new offer.
  if (status === "offer" && offerStatus === "expired") return ["interview", "rejected"];
  return (APPLICATION_TRANSITIONS[status] || []).filter((next) =>
    next !== "hired" || status !== "offer" || !offerStatus || offerStatus === "accepted");
};

/** Stages from which a recruiter may send a (new) offer. */
export const canSendOffer = (status: string, offerStatus?: string) =>
  ["under_review", "shortlisted", "interview"].includes(status) || (status === "offer" && offerStatus === "expired");
