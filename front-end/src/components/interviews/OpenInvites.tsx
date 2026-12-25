"use client";
import { Button } from "@/src/components/ui/button";
import { toast } from "sonner";
import { ui } from "@/src/components/layout/workspaceUi";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { useCancelInterviewInviteMutation, useGetInterviewInvitesQuery } from "@/src/redux/features/interviews/invitesApi";
import { confirmAction } from "@/src/lib/confirm";
/** Recruiter: who has been offered times and has not chosen yet. */
export default function OpenInvites() {
  const { data = [] } = useGetInterviewInvitesQuery(undefined, { refetchOnMountOrArgChange: true });
  const [cancel, { isLoading }] = useCancelInterviewInviteMutation();
  const waiting = data.filter((invite) => invite.status === "open");
  if (!waiting.length) return null;
  return <section className={ui.card} aria-labelledby="open-invites"><h2 id="open-invites" className={ui.h2}>Waiting for the candidate to choose</h2>
    <ul className="divide-y divide-line">{waiting.map((invite) => <li key={invite._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><span><strong className="text-ink">{(typeof invite.interviewee === "object" && invite.interviewee?.name) || "Candidate"}</strong> · {invite.job_id?.title}
      <br /><span className="text-ink-soft">{invite.slots.length ? `${invite.slots.length} ${invite.slots.length === 1 ? "time" : "times"} still open, until ${new Date(invite.expiresAt).toLocaleDateString()}` : "No open times left. Offer new ones from the applicant's page."}</span></span>
      <Button variant="outline" type="button" disabled={isLoading} onClick={async () => {
        if (!await confirmAction({ title: "Withdraw these interview times?", description: "The candidate can no longer choose one of them.", confirmLabel: "Withdraw times", danger: true })) return;
        try { await cancel(invite._id).unwrap(); toast.success("Times withdrawn"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "Unable to withdraw the times")); }
      }}>Withdraw</Button></li>)}</ul></section>;
}
