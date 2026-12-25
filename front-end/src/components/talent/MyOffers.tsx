"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, EyeOff, Hourglass, House } from "lucide-react";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import JobSeekerLayout from "@/src/components/JobSeeker/JobSeekerLayout";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Facts, Panel, Rows, Ticks, Who, textLink } from "@/src/components/public/blocks";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Notice } from "@/src/components/ui/notice";
import { useSeekerProfile } from "@/src/hooks/useSeekerProfile";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { jobPay, jobWord } from "@/src/lib/jobPresentation";
import { daysLeft } from "@/src/lib/offers";
import { counted } from "@/src/lib/stages";
import { useAnswerOfferMutation, useGetMyOffersQuery, type ReceivedOffer } from "@/src/redux/features/talent/talentApi";

const ANSWERS: Record<string, { text: string; tag: string; tone: "success" | "secondary" }> = { accepted: { text: "you said yes", tag: "Accepted", tone: "success" }, declined: { text: "you said no", tag: "Declined", tone: "secondary" }, expired: { text: "no longer open since", tag: "Ended", tone: "secondary" } };
const HIDDEN = ["Your name and photo", "Where you worked", "Email and phone"];
const monthOf = (value: string) => new Date(value).toLocaleDateString("en-GB", { month: "long" });
const pay = ({ salaryMin, salaryMax, currency, period }: ReceivedOffer) => jobPay({ salaryMin, salaryMax, salaryCurrency: currency, salaryPeriod: period });

export default function MyOffers() { return <JobSeekerLayout><Offers /></JobSeekerLayout>; }
function Offers() {
  const { data, isLoading, isError, refetch } = useGetMyOffersQuery(undefined, { refetchOnMountOrArgChange: true });
  const { profile, missing } = useSeekerProfile(), [answer, { isLoading: saving }] = useAnswerOfferMutation(), findable = !!profile?.privacy?.openToOffers;
  const router = useRouter();
  const respond = async (offer: ReceivedOffer, choice: "accept" | "decline") => {
    const company = offer.companyId?.companyName || "this company";
    if (!await confirmAction(choice === "accept" ? { title: "Accept this offer to talk?", description: `${company} will see your name and email, and a chat opens.`, confirmLabel: "Accept and share" } :
      { title: "Say no to this offer?", description: `${company} does not learn who you are.`, confirmLabel: "No, thank you", danger: true })) return;
    try { await answer({ id: offer._id, answer: choice }).unwrap(); toast.success(choice === "accept" ? "Accepted. You can write to them now." : "We told them no, without your name."); if (choice === "accept") router.push("/job-seeker/messages"); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "Your answer was not saved. Please try again.")); }
  };
  const open = data?.filter((offer) => offer.status === "sent") || [], answered = data?.filter((offer) => offer.status !== "sent") || [];
  const company = (offer: ReceivedOffer) => offer.companyId?.companyName || "Company", logo = (offer: ReceivedOffer, className: string) => <CompanyLogo name={company(offer)} src={offer.companyId?.companyLogo} className={className} />;
  return <div className="flex flex-col gap-6"><PageHeader title="Offers to talk">Employers write to you first and show the pay. They see your skills and wishes, not your name, until you accept.</PageHeader>
    <Columns className="lg:grid-cols-[minmax(0,1fr)_300px]" main={<>
      {(profile || missing) && !findable && <Notice>Employers cannot find you yet. <Link href="/job-seeker/privacy" className={textLink}>Turn on offers in Privacy</Link>.</Notice>}
      <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="offers" />
      {data && !open.length && <Panel><p className="text-field text-ink-soft">{answered.length ? "No new offers right now." : "No offers yet. A complete list of skills helps employers find you."}</p></Panel>}
      {open.map((offer) => <Panel key={offer._id} as="article" className="gap-4.5"><div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <Who picture={logo(offer, "size-13")} name={<span className="text-lg">{offer.title}</span>} note={offer.companyId ? <Link href={`/company/${offer.companyId._id}`} className="hover:text-brand">{[company(offer), offer.jobId?.location].filter(Boolean).join(", ")}</Link> : company(offer)} /><h2 className="text-prose font-bold tracking-[-.015em] text-ink sm:text-window">{pay(offer)}</h2></div>
        <p className="text-base leading-relaxed whitespace-pre-wrap text-ink">{offer.message}</p>
        <Facts items={[[House, jobWord(offer.jobId?.locationType)], [Clock, jobWord(offer.jobId?.type)], [Hourglass, daysLeft(offer.expiresAt) > 1 ? `${counted(daysLeft(offer.expiresAt), "day")} left to answer` : "Last day to answer"]]} />
        <div className="flex flex-wrap gap-2.5"><Button disabled={saving} onClick={() => void respond(offer, "accept")}>Accept and share my name</Button><Button variant="outline" disabled={saving} onClick={() => void respond(offer, "decline")}>No, thank you</Button>
          {offer.jobId && <Button asChild variant="outline"><Link href={`/job/${offer.jobId._id}`}>See the job</Link></Button>}</div></Panel>)}
      {answered.length > 0 && <Panel title="Answered"><Rows className="*:first:pt-1 *:last:pb-0">{answered.map((offer) => { const { text, tag, tone } = ANSWERS[offer.status] || ANSWERS.expired, on = offer.status === "expired" ? offer.expiresAt : offer.answeredAt || offer.createdAt; return <li key={offer._id} className="flex flex-wrap items-center justify-between gap-3">
        <Who picture={logo(offer, "size-10.5")} name={offer.title} note={`${company(offer)}, ${text}${offer.status === "expired" ? "" : " in"} ${monthOf(on)}`} /><div className="flex items-center gap-2.5">{offer.status === "accepted" && <Button asChild variant="outline"><Link href="/job-seeker/messages">Open the chat</Link></Button>}<Badge variant={tone}>{tag}</Badge></div></li>; })}</Rows></Panel>}
    </>} side={<Panel title="What they see now">{findable ? <Ticks items={["Your headline and skills", "Level, place and start date", "Badges and the pay you hope for"]} /> : <p className="text-field text-ink-soft">Nothing. Offers are turned off.</p>}
      <h3 className="text-base font-bold text-ink">What they do not see</h3><ul className="flex flex-col gap-2.5">{HIDDEN.map((text) => <li key={text} className="flex items-center gap-2.5 text-field text-ink"><EyeOff aria-hidden="true" className="size-4.5 shrink-0 text-ink-soft" />{text}</li>)}</ul>
      <Button asChild variant="outline" className="w-full"><Link href="/job-seeker/privacy">Change this</Link></Button></Panel>} /></div>;
}
