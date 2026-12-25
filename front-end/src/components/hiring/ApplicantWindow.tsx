"use client";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { Dialog, DialogContent, DialogTitle } from "@/src/components/ui/dialog";
import { useGetApplicantQuery } from "@/src/redux/features/hiring/hiringApi";
import MakeOffer from "./MakeOffer";
import PlanInterview from "./PlanInterview";
import RejectApplicant from "./RejectApplicant";

export type ApplicantStep = "plan" | "offer" | "reject";
const LOOK = { plan: [PlanInterview, "sm:max-w-180"], offer: [MakeOffer, "sm:max-w-170"], reject: [RejectApplicant, "sm:max-w-150"] } as const;
/** The windows that take one applicant a step further. They open from the board, the applicant's page, the chat and the interviews. */
export default function ApplicantWindow({ step, id, onClose }: { step: ApplicantStep; id: string; onClose: () => void }) {
  const { data, isError, refetch } = useGetApplicantQuery(id), [Content, width] = LOOK[step];
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent aria-describedby={undefined} className={`content-start gap-5 sm:p-7 ${width}`}>
    {data ? <Content person={data} onClose={onClose} /> : <><DialogTitle className="sr-only">Applicant</DialogTitle>{isError ? <ErrorState title="This person could not be loaded" description="Check your connection and try again." onRetry={() => void refetch()} /> : <p role="status" className="py-10 text-center text-field text-ink-soft">Loading…</p>}</>}
  </DialogContent></Dialog>;
}
