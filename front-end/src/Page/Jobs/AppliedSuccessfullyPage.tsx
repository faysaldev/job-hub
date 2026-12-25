"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { WorkspaceLoading } from "@/src/components/feedback/LoadingStates";
import ApplicationResult from "@/src/components/jobs/ApplicationResult";
import { Button } from "@/src/components/ui/button";
import { waitingTime } from "@/src/lib/companyInsights";
import { useGetJobByIdQuery } from "@/src/redux/features/jobs/jobsApi";
import { useGetReplyTimeQuery } from "@/src/redux/features/reviews/reviewsApi";
import { useGetPaymentDetailsQuery } from "@/src/redux/features/stripe/stripeApi";

/** Who has the application now, and how long they usually need. */
function Sent({ jobId }: { jobId: string }) {
  const { data } = useGetJobByIdQuery(jobId, { skip: !/^[a-f\d]{24}$/i.test(jobId) });
  const company = data?.data?.company as unknown as { _id?: string; companyName?: string } | undefined;
  const { data: reply } = useGetReplyTimeQuery(company?._id || "", { skip: !company?._id });
  return <ApplicationResult title={`Your application is with ${company?.companyName || "the employer"}`}>We will tell you when they read it.{reply && ` They usually answer in ${waitingTime(reply.medianHours)}.`}</ApplicationResult>;
}

function Result() {
  const params = useSearchParams(), session = params.get("session_id") || "";
  const { data, isLoading, isError, refetch } = useGetPaymentDetailsQuery(session, { skip: !session, pollingInterval: session ? 5000 : 0, refetchOnMountOrArgChange: true });
  const payment = data?.data;
  if (isLoading) return <WorkspaceLoading />;
  if (!session) return <Sent jobId={params.get("job") || ""} />;
  const amount = typeof payment?.amountTotal === "number" ? ` You paid $${payment.amountTotal.toFixed(2)}.` : "";
  if (payment?.completed) return <ApplicationResult title="Sent and highlighted">Your payment arrived and your application is highlighted.{amount} This does not change how the employer decides.</ApplicationResult>;
  if (payment?.checkoutStatus === "expired" || payment?.benefitStatus === "refunded")
    return <ApplicationResult title="Your application was sent">The payment did not go through or was returned, so it is not highlighted. The employer still has your application.</ApplicationResult>;
  return <ApplicationResult waiting={!isError} title="Your application was sent" extra={<Button variant="link" onClick={() => void refetch()}>Check the payment again</Button>}>
    {isError ? "We could not check your payment just now." : "We are waiting for your payment to be confirmed. This page updates by itself."} The employer has your application either way.</ApplicationResult>;
}
export default function AppliedSuccessfullyPage() { return <Suspense fallback={<WorkspaceLoading />}><Result /></Suspense>; }
