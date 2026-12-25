"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { BadgeCheck, CalendarCheck, MapPin, Search } from "lucide-react";
import { toast } from "sonner";
import { ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import Pager from "@/src/components/matching/Pager";
import { Facts, Panel, Rows, Tags, textLink } from "@/src/components/public/blocks";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Badge, type BadgeVariant } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Notice } from "@/src/components/ui/notice";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { pastDay } from "@/src/lib/dates";
import { jobPay } from "@/src/lib/jobPresentation";
import { daysLeft } from "@/src/lib/offers";
import { LEVEL_WORDS, START_WORDS } from "@/src/lib/profileWords";
import { counted } from "@/src/lib/stages";
import { useGetWorkspaceJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import { useGetSentOffersQuery, useGetTalentQuery, useWithdrawOfferMutation, type OfferStatus, type SentOffer, type TalentFilters, type TalentPerson } from "@/src/redux/features/talent/talentApi";
import OfferForm, { NoFace } from "./OfferForm";

const wishOf = ({ expectedPay: pay }: TalentPerson) => !pay ? undefined : pay.max ? jobPay({ salaryMin: pay.min, salaryMax: pay.max, salaryCurrency: pay.currency }, false) : `${jobPay({ salaryMin: pay.min, salaryMax: pay.min, salaryCurrency: pay.currency }, false).split(" to ")[0]} or more`;

function Person({ person, full, onOffer }: { person: TalentPerson; full: boolean; onOffer: () => void }) {
  const wish = wishOf(person);
  return <li className="flex min-w-0 flex-col gap-3.5 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
    <div className="flex items-start gap-3"><NoFace /><div className="min-w-0 flex-1"><h2 className="text-base leading-snug font-bold wrap-break-word text-ink">{person.designation || "No headline"}</h2><p className="text-note text-ink-soft">{[LEVEL_WORDS[person.experienceLevel || ""], /^\d+$/.test(person.totalExperience || "") ? counted(Number(person.totalExperience), "year") : person.totalExperience].filter(Boolean).join(", ")}</p></div>{person.match && <Badge variant="brand">{person.match.score}% fit</Badge>}</div>
    <Facts items={[[MapPin, person.userLocation], [CalendarCheck, START_WORDS[person.availability || ""]]]} /><Tags items={person.skills} max={8} label="Skills" />
    {person.badges.length > 0 && <p className="flex items-center gap-1.5 text-note text-ink"><BadgeCheck aria-hidden="true" className="size-4.25 shrink-0 text-brand" />Has a badge for {person.badges.slice(0, 2).join(" and ")}{person.badges.length > 2 && ` and ${person.badges.length - 2} more`}</p>}
    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5"><div>{wish && <><p className="text-note text-ink-soft">Hopes for</p><p className="text-field leading-snug font-bold text-ink">{wish}</p></>}</div><Button type="button" disabled={full} onClick={onOffer}>Offer to talk</Button></div>
  </li>;
}

function Find() {
  const [text, setText] = useState({ jobId: "", experienceLevel: "", skill: "", location: "" }), [filters, setFilters] = useState<TalentFilters>({ page: 1 }), [chosen, setChosen] = useState<TalentPerson | null>(null);
  const { data: jobs } = useGetWorkspaceJobsQuery({ status: "published", limit: 50 });
  const { data, isLoading, isFetching, isError, refetch } = useGetTalentQuery(filters, { refetchOnMountOrArgChange: true });
  const change = (next: TalentFilters) => setFilters((old) => Object.fromEntries(Object.entries({ ...old, page: 1, ...next }).filter(([, value]) => value)) as TalentFilters);
  if (data && !isFetching && (filters.page || 1) > Math.max(1, data.pagination.totalPages)) change({ page: Math.max(1, data.pagination.totalPages) });
  const open = (jobs?.data.jobs || []).filter((job) => !job.expired), full = !!data && data.plan.used >= data.plan.limit;
  const field = (name: keyof typeof text) => ({ id: `find-${name}`, value: text[name], onChange: (event: { target: { value: string } }) => setText({ ...text, [name]: event.target.value }) });
  return <div className="flex flex-col gap-6">
    <form className="grid items-end gap-3 rounded-2xl border border-line bg-white p-4.5 shadow-sm sm:grid-cols-2 xl:grid-cols-[repeat(4,minmax(0,1fr))_auto]" onSubmit={(event: FormEvent) => { event.preventDefault(); change({ ...text, skill: text.skill.trim(), location: text.location.trim() }); }}>
      <Field id="find-jobId" label="For a job"><NativeSelect {...field("jobId")}><option value="">Any job</option>{open.map((job) => <option key={job._id} value={job._id}>{job.title}</option>)}</NativeSelect></Field>
      <Field id="find-experienceLevel" label="Level"><NativeSelect {...field("experienceLevel")}><option value="">Any level</option>{Object.entries(LEVEL_WORDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></Field>
      <Field id="find-skill" label="Skill"><Input maxLength={100} placeholder="Any skill" {...field("skill")} /></Field><Field id="find-location" label="Place"><Input maxLength={100} placeholder="Any place" {...field("location")} /></Field><Button><Search />Search</Button></form>
    {full && <Notice tone="warning">You have sent all {data.plan.limit} offers of this month. <Link href="/recruiter/billing" className="font-bold underline">See plans</Link></Notice>}
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="people" />
    {data && !data.people.length && <Panel as="div"><p className="text-field text-ink-soft">Nobody fits right now. Try fewer filters, or come back later.</p></Panel>}
    {!!data?.people.length && <ul aria-label="People open to offers" className={`grid gap-4.5 sm:grid-cols-2 xl:grid-cols-3 ${isFetching ? "opacity-70" : ""}`}>{data.people.map((person) => <Person key={person.talentId} person={person} full={full} onOffer={() => setChosen(person)} />)}</ul>}
    <Pager bare pagination={data?.pagination} busy={isFetching} onPage={(page) => change({ page })} />
    {chosen && <OfferForm person={chosen} wish={wishOf(chosen)} jobs={open} jobId={filters.jobId} onClose={() => setChosen(null)} />}
  </div>;
}

const STATUS: Record<OfferStatus, [string, BadgeVariant]> = { sent: ["No answer yet", "secondary"], accepted: ["Accepted", "success"], declined: ["Declined", "secondary"], expired: ["No answer came", "secondary"], withdrawn: ["You took it back", "secondary"] };
function SentRow({ offer }: { offer: SentOffer }) {
  const [withdraw, { isLoading }] = useWithdrawOfferMutation(), [word, look] = STATUS[offer.status], left = daysLeft(offer.expiresAt), name = offer.status === "accepted" ? offer.person?.name : undefined;
  const takeBack = async () => {
    if (!await confirmAction({ title: "Take this offer back?", description: "It still counts towards this month.", confirmLabel: "Take it back", danger: true })) return;
    try { await withdraw(offer._id).unwrap(); toast.success("Offer taken back"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The offer was not taken back")); }
  };
  return <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3"><div className="min-w-0 space-y-0.5"><p className="text-field leading-snug font-bold wrap-break-word text-ink">{offer.seen.designation || offer.title}</p><p className="text-note text-ink-soft">For {offer.title}, sent {pastDay(offer.createdAt)}{offer.status === "sent" && `, ${counted(left, "day")} left`}</p></div>
    <div className="flex flex-wrap items-center gap-2"><Badge variant={look}>{name ? `Accepted: ${name}` : word}</Badge>
      {offer.status === "sent" && <Button variant="outline" disabled={isLoading} onClick={() => void takeBack()}>Take back</Button>}
      {offer.status === "accepted" && offer.person?._id && <>{offer.person.profileId && <Button asChild variant="outline"><Link href={`/candidates/${offer.person.profileId}`}>Profile</Link></Button>}<Button asChild variant="outline"><Link href="/recruiter/messages">Message</Link></Button></>}</div></li>;
}
export default function TalentWorkspace() { return <RecruiterLayout><Talent /></RecruiterLayout>; }
function Talent() {
  const { data, isLoading, isError, refetch } = useGetSentOffersQuery(undefined, { refetchOnMountOrArgChange: true }), plan = data?.plan, offers = data?.offers || [], [tab, setTab] = useState("find");
  const list = (rows: SentOffer[], all?: boolean) => <Panel title="Sent" action={all ? undefined : <button type="button" onClick={() => setTab("sent")} className={`cursor-pointer text-sm ${textLink}`}>See all</button>}>{rows.length ? <Rows className="*:py-3.5">{rows.map((offer) => <SentRow key={offer._id} offer={offer} />)}</Rows> : <p className="text-field text-ink-soft">You have not written to anyone yet.</p>}</Panel>;
  return <Tabs value={tab} onValueChange={setTab} className="gap-6"><PageHeader title="Offers to talk">Write first, with the pay shown. You see skills and wishes. The name appears when the person accepts.</PageHeader>
    <div className="flex flex-wrap items-center justify-between gap-4"><TabsList aria-label="View"><TabsTrigger value="find">Find people</TabsTrigger><TabsTrigger value="sent">Sent{data ? ` ${offers.length}` : ""}</TabsTrigger></TabsList>{plan && plan.limit > 0 && <p className="text-note text-ink-soft">{Math.max(0, plan.limit - plan.used)} of {plan.limit} offers left this month</p>}</div>
    <TabsContent value="find" className="flex flex-col gap-6"><Find />{offers.length > 0 && list(offers.slice(0, 3))}</TabsContent>
    <TabsContent value="sent">{data ? list(offers, true) : <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="offers" />}</TabsContent></Tabs>;
}
