"use client";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Panel } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import type { ApplicationPage } from "@/src/redux/features/applications/applicationsApi";
import { useCreateCheckoutSessionMutation, useGetBoostOfferQuery } from "@/src/redux/features/stripe/stripeApi";

/** Paying to stand on top of the employer's list, also when the first try was not finished. */
export default function Highlight({ application }: { application: ApplicationPage }) {
  const { data: price } = useGetBoostOfferQuery(), [startCheckout, { isLoading }] = useCreateCheckoutSessionMutation(), router = useRouter();
  const paid = application.boostPaymentStatus === "paid" && !!application.paid_amount, cents = price?.data.priceCents;
  if (paid || application.boostPaymentStatus === "refunded") return <Panel title="Highlight"><p className="text-sm leading-relaxed text-ink-soft">{paid ? `Highlighted for $${application.paid_amount!.toFixed(2)}. Employers see it near the top.` : "We returned your payment for the highlight."}</p></Panel>;
  if (!price?.data.available || typeof cents !== "number" || !["applied", "under_review", "shortlisted", "interview"].includes(application.status) || application.isWithdrawn) return null;
  const pay = async () => {
    try {
      const { data } = await startCheckout({ applicationId: application._id }).unwrap();
      if (data.checkoutUrl) window.location.assign(data.checkoutUrl);
      else if (data.status === "verifying") router.push(`/applied-successfully?session_id=${encodeURIComponent(data.sessionId)}`);
      else toast.error("The payment page is not available. Your application stays as it is.");
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "The payment page could not be opened. Your application is saved.")); }
  };
  return <Panel title="Stand out"><p className="text-sm leading-relaxed text-ink-soft">Show this application near the top of the employer&apos;s list for ${(cents / 100).toFixed(2)}. It does not change how they decide.</p>
    <Button variant="outline" className="w-full" loading={isLoading} onClick={() => void pay()}>{!isLoading && <Sparkles />}{application.boostPaymentStatus === "pending" ? "Finish highlight payment" : "Highlight it"}</Button></Panel>;
}
