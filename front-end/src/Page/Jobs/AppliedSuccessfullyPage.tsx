"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CircleCheck, Clock } from "lucide-react";
import { WorkspaceLoading } from "@/src/components/feedback/LoadingStates";
import ApplicationResult from "@/src/components/jobs/ApplicationResult";
import { Button } from "@/src/components/ui/button";
import { useGetPaymentDetailsQuery } from "@/src/redux/features/stripe/stripeApi";

const NEXT = { title: "What happens next", items: [["The employer reads it", "You can see in My applications when they opened it."], ["We tell you about changes", "You get a notification for a new stage, a message or an interview."], ["You can keep looking", "Applying to more than one job is normal."]] as Array<[string, string]> };

function Result() {
  const session = useSearchParams().get("session_id") || "";
  const { data, isLoading, isError, refetch } = useGetPaymentDetailsQuery(session, { skip: !session, pollingInterval: session ? 5000 : 0, refetchOnMountOrArgChange: true });
  const payment = data?.data;
  if (isLoading) return <WorkspaceLoading />;
  if (!session) return <ApplicationResult title="Your application was sent" next={NEXT}>The employer has it now.</ApplicationResult>;
  const amount = typeof payment?.amountTotal === "number" ? ` You paid $${payment.amountTotal.toFixed(2)}.` : "";
  if (payment?.completed) return <ApplicationResult title="Sent and highlighted" next={NEXT}>Your payment arrived and your application is highlighted.{amount} This does not change how the employer decides.</ApplicationResult>;
  if (payment?.checkoutStatus === "expired" || payment?.benefitStatus === "refunded")
    return <ApplicationResult title="Your application was sent" next={NEXT}>The payment did not go through or was returned, so it is not highlighted. The employer still has your application.</ApplicationResult>;
  return <ApplicationResult icon={isError ? CircleCheck : Clock} title="Your application was sent" next={NEXT} extra={<Button variant="link" className="mt-3" onClick={() => void refetch()}>Check the payment again</Button>}>
    {isError ? "We could not check your payment just now." : "We are waiting for your payment to be confirmed. This page updates by itself."} The employer has your application either way.</ApplicationResult>;
}
export default function AppliedSuccessfullyPage() { return <Suspense fallback={<WorkspaceLoading />}><Result /></Suspense>; }
