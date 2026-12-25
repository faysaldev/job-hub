"use client";
import { toast } from "sonner";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { useUpdateATSMutation, type ATSAction } from "@/src/redux/features/applications/applicationsApi";
import type { ATSApplication } from "@/src/redux/features/hiring/hiringApi";

type Movable = Pick<ATSApplication, "_id" | "status" | "allowedTransitions" | "canSendOffer" | "canChangeOffer"> & { applicant?: { name?: string } | null };
export const PLACES: Record<string, string> = { applied: "Applied", under_review: "Read", shortlisted: "Shortlisted", interview: "Interview", offer: "Offer", hired: "Hired", rejected: "Not selected" };
const ORDER = Object.keys(PLACES);
/** Where one applicant may go from here. The server decides which steps are open; "offer" and "rejected" need a window of their own. */
export function useMoveApplicant(row?: Movable) {
  const [act, { isLoading }] = useUpdateATSMutation(), name = row?.applicant?.name || "This person";
  const targets = ORDER.filter((stage) => (row?.allowedTransitions as string[] | undefined)?.includes(stage) || (stage === "offer" && (row?.canSendOffer || row?.canChangeOffer)));
  const run = async (body: ATSAction, done?: string) => {
    if (!row) return false;
    try { await act({ applicationId: row._id, body }).unwrap(); if (done) toast.success(done); return true; }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "This was not saved")); return false; }
  };
  const move = async (stage: string) => {
    if (stage === "hired" && !await confirmAction({ title: `Is ${name} hired?`, description: "We tell them at once that they got the job. This cannot be undone.", confirmLabel: "Mark as hired" })) return;
    await run({ action: "stage", status: stage as "interview" }, `${name} is now in ${PLACES[stage]}`);
  };
  return { targets, move, run, busy: isLoading };
}
