"use client";
import { useState, type FormEvent } from "react";
import { Hourglass, Send, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogBar, DialogContent, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Notice } from "@/src/components/ui/notice";
import { Textarea } from "@/src/components/ui/textarea";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import type { WorkspaceJob } from "@/src/redux/features/jobs/jobsApi";
import { PAY_PERIODS, useSendOfferMutation, type OfferPay, type TalentPerson } from "@/src/redux/features/talent/talentApi";

const PAID: Record<string, string> = { hourly: "An hour", daily: "A day", weekly: "A week", monthly: "A month", yearly: "A year" };
const fromJob = (job?: WorkspaceJob) => ({ title: job?.title || "", salaryMin: String(job?.salaryMin || ""), salaryMax: String(job?.salaryMax || ""), currency: job?.salaryCurrency || "USD", period: (job?.salaryPeriod || "yearly") as OfferPay["period"] });
export function NoFace({ className = "size-12" }: { className?: string }) { return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-gray-100 text-ink-soft ${className}`}><UserRound strokeWidth={1.8} className="size-6" /></span>; }

/** Starts from the chosen job, so its pay does not have to be typed again. */
export default function OfferForm({ person, wish, jobs, jobId, onClose }: { person: TalentPerson; wish?: string; jobs: WorkspaceJob[]; jobId?: string; onClose: () => void }) {
  const [job, setJob] = useState(jobId || jobs[0]?._id || ""), [form, setForm] = useState({ ...fromJob(jobs.find((row) => row._id === job)), message: "" });
  const [send, { isLoading }] = useSendOfferMutation();
  const field = (name: keyof typeof form) => ({ id: `talk-${name}`, required: true, value: form[name], onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }) });
  const choose = (id: string) => { setJob(id); if (id) setForm({ ...form, ...fromJob(jobs.find((row) => row._id === id)) }); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try { await send({ ...form, talentId: person.talentId, ...(job ? { jobId: job } : {}), currency: form.currency.toUpperCase(), salaryMin: Number(form.salaryMin), salaryMax: Number(form.salaryMax) }).unwrap(); toast.success("Sent. We tell you when they answer."); onClose(); }
    catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "The offer was not sent")); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent aria-describedby={undefined} className="content-start sm:max-w-155 sm:p-7"><form onSubmit={submit} className="flex flex-col gap-5"><DialogTitle className="pr-12">Offer to talk</DialogTitle>
    <div className="flex items-center gap-3"><NoFace /><div className="min-w-0"><p className="text-base leading-normal font-bold wrap-break-word text-ink">{[person.designation || "No headline", person.userLocation?.split(",")[0]].filter(Boolean).join(", ")}</p>{wish && <p className="text-note text-ink-soft">Hopes for {wish}</p>}</div></div>
    <Field id="talk-job" label="For which job"><NativeSelect id="talk-job" value={job} onChange={(event) => choose(event.target.value)}>{jobs.map((row) => <option key={row._id} value={row._id}>{row.title}</option>)}<option value="">Something not posted yet</option></NativeSelect></Field>
    {!job && <Field id="talk-title" label="What you would call the job"><Input minLength={3} maxLength={120} {...field("title")} /></Field>}
    <div className="grid grid-cols-2 gap-4"><Field id="talk-salaryMin" label="Pay from"><Input type="number" min={1} step="any" {...field("salaryMin")} /></Field><Field id="talk-salaryMax" label="Pay to"><Input type="number" min={1} step="any" {...field("salaryMax")} /></Field>
      <Field id="talk-currency" label="Currency"><Input maxLength={3} pattern="[A-Za-z]{3}" className="uppercase" {...field("currency")} /></Field><Field id="talk-period" label="Paid for"><NativeSelect {...field("period")}>{PAY_PERIODS.map((period) => <option key={period} value={period}>{PAID[period]}</option>)}</NativeSelect></Field></div>
    <Field id="talk-message" label="Your message" hint="Say why you write to this person"><Textarea rows={4} minLength={20} maxLength={2000} {...field("message")} /></Field>
    <Notice icon={Hourglass}>The person has 14 days to answer. If they do not, you can write to them again after 90 days.</Notice>
    <DialogBar><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button loading={isLoading}>{!isLoading && <Send />}Send offer to talk</Button></DialogBar></form></DialogContent></Dialog>;
}
