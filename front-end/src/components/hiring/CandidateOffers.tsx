"use client";
import { toast } from "sonner";
import { ui } from "@/src/components/layout/workspaceUi";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { useGetUserApplicationsQuery, useUpdateATSMutation } from "@/src/redux/features/applications/applicationsApi";
import { type ATSApplication } from "@/src/redux/features/hiring/hiringApi";

/** Job offers and the candidate's answer. Nothing to show, nothing on the page; the list below reports loading errors. */
export default function CandidateOffers() {
  const { data } = useGetUserApplicationsQuery();
  const [respond, { isLoading }] = useUpdateATSMutation();
  const offers = ((data || []) as unknown as ATSApplication[]).filter((app) => app.status === "offer" && !!app.offer);
  if (!offers.length) return null;
  const answer = async (applicationId: string, decision: "accepted" | "declined") => {
    if (decision === "declined" && !await confirmAction({ title: "Decline this job offer?", description: "The employer will be told, and you cannot undo this.", confirmLabel: "Decline", danger: true })) return;
    try { await respond({ applicationId, body: { action: "offer-response", decision } }).unwrap(); toast.success(decision === "accepted" ? "Offer accepted. We told the employer." : "Offer declined. We told the employer."); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "Your answer was not sent. Please try again.")); }
  };
  return (
    <section className={ui.card} aria-labelledby="job-offers"><h2 id="job-offers" className={ui.h2}>Job offers</h2>
      <ul className="mt-4 divide-y divide-line">{offers.map(({ _id, job_id, offer }) => { if (!offer) return null; const late = Date.parse(offer.expiresAt) <= Date.now(); return (
        <li key={_id} className="flex flex-wrap items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"><div className="min-w-0"><p className="font-semibold text-ink">{job_id?.title || "Job offer"}</p>
          <p className="mt-1 text-sm text-ink-soft">{offer.currency} {offer.salary?.toLocaleString()} · Answer by {new Date(offer.expiresAt).toLocaleDateString(undefined, { dateStyle: "medium" })}</p>
          {offer.message && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-ink-soft">{offer.message}</p>}</div>
          {offer.status === "sent" && !late ? <div className="flex gap-2.5"><Button disabled={isLoading} onClick={() => void answer(_id, "accepted")}>Accept</Button><Button variant="outline" disabled={isLoading} onClick={() => void answer(_id, "declined")}>Decline</Button></div>
            : <Badge variant="secondary" className="capitalize">{late && offer.status === "sent" ? "Expired" : offer.status}</Badge>}</li>); })}</ul>
    </section>
  );
}
