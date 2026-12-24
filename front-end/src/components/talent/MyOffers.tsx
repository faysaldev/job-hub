"use client";
import Link from "next/link";
import { toast } from "sonner";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { Empty, ListState, PageHeader, ui } from "@/src/components/layout/workspaceUi";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { daysLeft, payText } from "@/src/lib/offers";
import { useAnswerOfferMutation, useGetMyOffersQuery, type ReceivedOffer } from "@/src/redux/features/talent/talentApi";
import { useGetSeekerProfileQuery } from "@/src/redux/features/seeker/seekerApi";

const STATUS: Record<string, string> = { accepted: "You accepted", declined: "You declined", expired: "No longer open" };
export default function MyOffers() {
  const { data, isLoading, isError, refetch } = useGetMyOffersQuery(undefined, { refetchOnMountOrArgChange: true });
  const { data: profile } = useGetSeekerProfileQuery();
  const open = (profile as { data?: { privacy?: { openToOffers?: boolean } } } | undefined)?.data?.privacy?.openToOffers;
  const [answer, { isLoading: saving }] = useAnswerOfferMutation();
  const respond = async (offer: ReceivedOffer, choice: "accept" | "decline") => {
    const company = offer.companyId?.companyName || "this company";
    if (!await confirmAction(choice === "accept" ? { title: "Accept this offer to talk?", description: `${company} will see your name and email, and a chat will open.`, confirmLabel: "Accept and share" } :
      { title: "Decline this offer?", description: `${company} will not learn who you are.`, confirmLabel: "Decline", danger: true })) return;
    try { await answer({ id: offer._id, answer: choice }).unwrap(); toast.success(choice === "accept" ? "Accepted. A chat with the company is open." : "Declined"); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "Your answer was not saved")); }
  };
  return <JobSeekerLayout><div className="mx-auto max-w-4xl space-y-6 pb-12"><PageHeader kicker="Stand out" title="Offers to talk">Employers write to you first, with the pay shown. They see your skills and wishes, not who you are, until you accept.</PageHeader>
    {profile && !open && <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 text-sm text-slate-800">Employers cannot find you yet. <Link href="/job-seeker/privacy" className="font-semibold text-[#163B5C] underline">Turn on offers in your privacy settings</Link>.</div>}
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="offers" />{data && !data.length && <Empty>No offers yet. A complete list of skills helps employers find you.</Empty>}
    {data?.map((offer) => <article key={offer._id} className={ui.card}><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className={ui.h2}>{offer.title}</h2>
      <p className="text-sm text-slate-600">{offer.companyId ? <Link href={`/company/${offer.companyId._id}`} className="font-medium text-[#163B5C] hover:underline">{offer.companyId.companyName}</Link> : "Company"}{offer.jobId && <> · <Link href={`/job/${offer.jobId._id}`} className="hover:underline">See the job</Link></>}</p></div>
      <p className="text-lg font-semibold text-[#163B5C]">{payText(offer)}</p></div>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{offer.message}</p>
      {offer.status === "sent" ? <div className="mt-4 flex flex-wrap items-center gap-2"><button type="button" className={ui.primary} disabled={saving} onClick={() => void respond(offer, "accept")}>Accept and share my name</button>
        <button type="button" className={ui.secondary} disabled={saving} onClick={() => void respond(offer, "decline")}>Decline</button><span className="ml-1 text-xs text-slate-600">{daysLeft(offer.expiresAt)} {daysLeft(offer.expiresAt) === 1 ? "day" : "days"} left to answer</span></div> :
        <p className="mt-4 text-sm font-medium text-slate-600">{STATUS[offer.status]}{offer.status === "accepted" && <> · <Link href="/job-seeker/messages" className="text-[#163B5C] underline">Open messages</Link></>}</p>}</article>)}
  </div></JobSeekerLayout>;
}
