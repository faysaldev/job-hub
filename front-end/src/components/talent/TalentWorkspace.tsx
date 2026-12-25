"use client";
import { Notice } from "@/src/components/ui/notice";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Empty, ListState, PageHeader, ui } from "@/src/components/layout/workspaceUi";
import MatchBadge from "@/src/components/matching/MatchBadge";
import Pager from "@/src/components/matching/Pager";
import BadgeList from "@/src/components/skill-tests/BadgeList";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { daysLeft, payText } from "@/src/lib/offers";
import { useGetWorkspaceJobsQuery, type WorkspaceJob } from "@/src/redux/features/jobs/jobsApi";
import { useGetSentOffersQuery, useGetTalentQuery, useWithdrawOfferMutation, type TalentFilters, type TalentPerson } from "@/src/redux/features/talent/talentApi";
import OfferForm from "./OfferForm";
import { confirmAction } from "@/src/lib/confirm";

const LEVELS = { "entry-level": "Entry level", "mid-level": "Mid level", "senior-level": "Senior level", expert: "Expert" } as Record<string, string>;
const AVAILABLE = { immediately: "available now", "1-week": "available in 1 week", "2-weeks": "available in 2 weeks", "1-month": "available in 1 month" } as Record<string, string>;
function Person({ person, job, full }: { person: TalentPerson; job?: WorkspaceJob; full: boolean }) {
  const [writing, setWriting] = useState(false);
  const facts = [LEVELS[person.experienceLevel || ""], person.totalExperience, person.userLocation, AVAILABLE[person.availability || ""]].filter(Boolean).join(" · "), pay = person.expectedPay;
  return <li className="p-5"><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold text-ink">{person.designation || "No headline shown"}</h3>{facts && <p className="mt-0.5 text-sm text-ink-soft">{facts}</p>}
    {pay && <p className="mt-0.5 text-sm text-ink-soft">Hopes for {pay.currency} {pay.min.toLocaleString("en-US")}{pay.max ? ` – ${pay.max.toLocaleString("en-US")}` : " or more"} a year</p>}</div>{person.match && <MatchBadge match={person.match} />}</div>
    <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Skills">{person.skills.slice(0, 15).map((skill) => <li key={skill} className={ui.chip}>{skill}</li>)}</ul>{person.badges.length > 0 && <div className="mt-3"><BadgeList skills={person.badges} /></div>}
    {writing ? <OfferForm talentId={person.talentId} job={job} onClose={() => setWriting(false)} /> : <Button variant="outline" className="mt-4" type="button" disabled={full} onClick={() => setWriting(true)}>Offer to talk</Button>}</li>;
}
function Find() {
  const [text, setText] = useState({ skill: "", location: "" });
  const [filters, setFilters] = useState<TalentFilters>({ page: 1 });
  const { data: jobs } = useGetWorkspaceJobsQuery({ status: "published", limit: 50 });
  const { data, isLoading, isFetching, isError, refetch } = useGetTalentQuery(filters, { refetchOnMountOrArgChange: true });
  const change = (next: TalentFilters) => setFilters((old) => Object.fromEntries(Object.entries({ ...old, page: 1, ...next }).filter(([, value]) => value)) as TalentFilters);
  if (data && !isFetching && (filters.page || 1) > Math.max(1, data.pagination.totalPages)) change({ page: Math.max(1, data.pagination.totalPages) });
  const open = (jobs?.data.jobs || []).filter((job) => !job.expired), full = !!data && data.plan.used >= data.plan.limit;
  return <><form className={`${ui.card} grid gap-3 sm:grid-cols-2 lg:grid-cols-4`} onSubmit={(event: FormEvent) => { event.preventDefault(); change({ skill: text.skill.trim(), location: text.location.trim() }); }}>
    <label className={ui.label}>For a job<NativeSelect className="mt-1.5" value={filters.jobId || ""} onChange={(event) => change({ jobId: event.target.value })}><option value="">Any</option>{open.map((job) => <option key={job._id} value={job._id}>{job.title}</option>)}</NativeSelect></label>
    <label className={ui.label}>Level<NativeSelect className="mt-1.5" value={filters.experienceLevel || ""} onChange={(event) => change({ experienceLevel: event.target.value })}><option value="">Any</option>{Object.entries(LEVELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></label>
    <label className={ui.label}>Skill<Input className="mt-1.5" maxLength={100} value={text.skill} onChange={(event) => setText({ ...text, skill: event.target.value })} /></label><label className={ui.label}>Location<Input className="mt-1.5" maxLength={100} value={text.location} onChange={(event) => setText({ ...text, location: event.target.value })} /></label>
    <Button className="sm:w-fit">Search</Button></form>
    {full && <Notice tone="warning">You have sent all {data.plan.limit} offers in your plan this month. <Link href="/recruiter/billing" className="font-semibold underline">See plans</Link></Notice>}
    <section className={`overflow-hidden rounded-2xl border border-line bg-white shadow-sm ${isFetching && !isLoading ? "opacity-70" : ""}`} aria-label="People open to offers"><ListState loading={isLoading} error={isError} retry={() => void refetch()} what="people" />
      {data && !data.people.length && <p className="p-10 text-center text-sm text-ink-soft">Nobody matches right now. Try fewer filters, or come back later.</p>}
      {!!data?.people.length && <ul className="divide-y divide-line">{data.people.map((person) => <Person key={`${person.talentId}-${filters.jobId || ""}`} person={person} full={full} job={open.find((job) => job._id === filters.jobId)} />)}</ul>}
      <Pager pagination={data?.pagination} busy={isFetching} onPage={(page) => change({ page })} /></section></>;
}
const STATUS = { sent: "Waiting for an answer", accepted: "Accepted", declined: "Declined", expired: "No answer", withdrawn: "Withdrawn" };
function Sent() {
  const { data, isLoading, isError, refetch } = useGetSentOffersQuery(undefined, { refetchOnMountOrArgChange: true });
  const [withdraw, { isLoading: saving }] = useWithdrawOfferMutation();
  if (!data) return <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="offers" />;
  if (!data.offers.length) return <Empty>You have not sent any offers yet.</Empty>;
  return <ul className="space-y-4">{data.offers.map((offer) => <li key={offer._id} className={ui.card}><div className="flex flex-wrap items-start justify-between gap-3"><div className="text-sm"><h3 className="font-semibold text-ink">{offer.person?.name || offer.seen.designation || "Anonymous candidate"}</h3>
    {offer.person?.email && <a href={`mailto:${offer.person.email}`} className="text-ink underline">{offer.person.email}</a>}<p className="mt-1 text-ink-soft">{offer.title} · {payText(offer)}</p><p className="mt-1 text-ink-soft">{offer.seen.skills.slice(0, 8).join(", ")}</p></div>
    <span className={ui.chip}>{STATUS[offer.status]}{offer.status === "sent" ? `, ${daysLeft(offer.expiresAt)} days left` : ""}</span></div>
    {offer.status === "accepted" && offer.person?._id && <div className="mt-4 flex gap-2"><Link href="/recruiter/messages" className={ui.primary}>Open messages</Link>{offer.person.profileId && <Link href={`/candidates/${offer.person.profileId}`} className={ui.secondary}>View profile</Link>}</div>}
    {offer.status === "sent" && <Button variant="outline" className="mt-4" type="button" disabled={saving} onClick={async () => { if (!await confirmAction({ title: "Withdraw this offer?", description: "It still counts towards this month.", confirmLabel: "Withdraw offer", danger: true })) return;
      try { await withdraw(offer._id).unwrap(); toast.success("Offer withdrawn"); } catch (error: unknown) { toast.error(apiErrorMessage(error, "The offer was not withdrawn")); } }}>Withdraw</Button>}</li>)}</ul>;
}
export default function TalentWorkspace() {
  const [tab, setTab] = useState<"find" | "sent">("find");
  return <RecruiterLayout><div className="max-w-5xl space-y-6 pb-12"><PageHeader kicker="Reverse hiring" title="Offers to talk">Write first, with the pay shown. You see skills and wishes; the person&rsquo;s name appears once they accept.</PageHeader>
    <div role="group" aria-label="View" className="flex gap-2">{([["find", "Find people"], ["sent", "Offers sent"]] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)} className={tab === value ? ui.primary : ui.secondary}>{label}</button>)}</div>
    {tab === "find" ? <Find /> : <Sent />}</div></RecruiterLayout>;
}
