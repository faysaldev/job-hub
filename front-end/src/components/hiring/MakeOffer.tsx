"use client";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { FileText, Send } from "lucide-react";
import { toast } from "sonner";
import Avatar from "@/src/components/common/Avatar";
import { Who } from "@/src/components/public/blocks";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { DialogBar, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Notice } from "@/src/components/ui/notice";
import { Textarea } from "@/src/components/ui/textarea";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { CONTRACT_WORDS, PAID_FOR } from "@/src/lib/applicationStory";
import { dayInput } from "@/src/lib/dates";
import { useUpdateATSMutation } from "@/src/redux/features/applications/applicationsApi";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import type { ApplicantPage } from "@/src/redux/features/hiring/hiringApi";

/** "Rated 4.5 by 2 people". */
export const ratedBy = (ratings: ApplicantPage["ratings"]) => {
  if (!ratings.length) return "";
  const people = new Set(ratings.map((row) => row.by)).size;
  return `rated ${Math.round(ratings.reduce((sum, row) => sum + row.overall, 0) / ratings.length * 10) / 10} by ${people} ${people === 1 ? "person" : "people"}`;
};
/** A new offer, or a change to the one that has no answer yet. */
export default function MakeOffer({ person, onClose }: { person: ApplicantPage; onClose: () => void }) {
  const name = person.applicant?.name || "this person", first = name.split(" ")[0], old = person.canChangeOffer ? person.offer : undefined;
  const [form, setForm] = useState({ salary: String(old?.salary ?? ""), currency: old?.currency || "USD", period: old?.period || "yearly", startDate: old?.startDate?.slice(0, 10) || "", expires: old ? dayInput(0, new Date(old.expiresAt)) : dayInput(7),
    contract: old?.contract || "permanent", trialMonths: String(old?.trialMonths ?? 3), terms: old?.terms || "", message: old?.message || "" });
  const [letter, setLetter] = useState<{ id: string; name: string } | null>(old?.letter ? { id: old.letter.assetId, name: old.letter.name } : null);
  const [act, { isLoading }] = useUpdateATSMutation(), [upload, { isLoading: uploading }] = useUploadFileMutation();
  const field = (name: keyof typeof form) => ({ id: `offer-${name}`, value: form[name], onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }) });
  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    try { const { data } = await upload({ file, kind: "offer-letter" }).unwrap(); setLetter({ id: data.assetId, name: data.fileName || file.name }); }
    catch (error: unknown) { toast.error(apiErrorMessage(error, "The file was not added")); }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const { salary, currency, period, startDate, expires, contract, trialMonths, terms, message } = form;
    try {
      await act({ applicationId: person._id, body: { action: "offer", salary: Number(salary), currency: currency.toUpperCase(), period, contract, trialMonths: Number(trialMonths), expiresAt: new Date(`${expires}T23:59:00`).toISOString(),
        ...(startDate ? { startDate: `${startDate}T00:00:00.000Z` } : {}), ...(terms.trim() ? { terms: terms.trim() } : {}), ...(message.trim() ? { message: message.trim() } : {}), ...(letter ? { letterId: letter.id } : {}), ...(old ? { change: true } : {}) } }).unwrap();
      toast.success(old ? `Offer changed. We told ${first}.` : `Offer sent to ${first}.`); onClose();
    } catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "The offer was not sent")); }
  };
  if (!person.canSendOffer && !old) return <><DialogTitle className="pr-12">Make an offer to {name}</DialogTitle><Notice tone="warning">{person.status === "applied" ? "Read the application first. Then you can make an offer." : person.status === "offer" ? `${first} has already answered your offer.` : "This application is closed."}</Notice><DialogBar><Button variant="outline" onClick={onClose}>Close</Button></DialogBar></>;
  return <form onSubmit={submit} className="flex min-w-0 flex-col gap-5"><DialogTitle className="pr-12">{old ? `Change your offer to ${name}` : `Make an offer to ${name}`}</DialogTitle>
    <Who picture={<Avatar name={name} src={person.applicant?.image} className="size-12" />} name={<span className="text-base">{name}</span>} note={[person.job_id?.title, ratedBy(person.ratings)].filter(Boolean).join(", ")} />
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3"><Field id="offer-salary" label="Pay before tax" className="max-sm:col-span-2"><Input type="number" min={1} step="any" required {...field("salary")} /></Field>
      <Field id="offer-currency" label="Currency"><Input required maxLength={3} pattern="[A-Za-z]{3}" className="uppercase" {...field("currency")} /></Field>
      <Field id="offer-period" label="Paid for"><NativeSelect {...field("period")}>{Object.entries(PAID_FOR).map(([value, label]) => <option key={value} value={value}>{label.charAt(0).toUpperCase() + label.slice(1)}</option>)}</NativeSelect></Field>
      <Field id="offer-startDate" label="Start"><Input type="date" min={dayInput(1)} {...field("startDate")} /></Field><Field id="offer-expires" label="Answer before"><Input type="date" required min={dayInput()} {...field("expires")} /></Field>
      <Field id="offer-contract" label="Contract"><NativeSelect {...field("contract")}>{Object.entries(CONTRACT_WORDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</NativeSelect></Field>
      <Field id="offer-trialMonths" label="Trial time"><NativeSelect {...field("trialMonths")}><option value="0">None</option>{[1, 2, 3, 4, 5, 6, 9, 12].map((months) => <option key={months} value={months}>{months} {months === 1 ? "month" : "months"}</option>)}</NativeSelect></Field></div>
    <Field id="offer-terms" label="Terms"><Textarea rows={3} maxLength={2000} placeholder="Where and when they work, days of leave" {...field("terms")} /></Field>
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="flex min-w-0 items-center gap-3 text-sm font-bold text-ink"><FileText aria-hidden="true" strokeWidth={1.8} className="size-5.5 shrink-0 text-brand" /><span className="min-w-0 wrap-anywhere">{uploading ? "Adding your file…" : letter?.name || "No offer letter yet"}</span></p>
      <span className="flex flex-wrap gap-2">{letter && <Button type="button" variant="ghost" disabled={uploading} onClick={() => setLetter(null)}>Take it out</Button>}
        <label className={buttonVariants({ variant: "outline", className: "cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand has-disabled:pointer-events-none has-disabled:opacity-60" })}><input type="file" accept=".pdf,.docx" className="sr-only" disabled={uploading} onChange={(event) => void choose(event)} />{letter ? "Use another file" : "Add a file"}</label></span></div>
    <Field id="offer-message" label="Personal words"><Textarea rows={3} maxLength={4000} {...field("message")} /></Field>
    <Notice>{old ? `${first} gets a message about the change.` : `You can change the offer until ${first} answers.`}</Notice>
    <DialogBar><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button loading={isLoading} disabled={uploading}>{!isLoading && <Send />}{old ? "Send the change" : "Send offer"}</Button></DialogBar></form>;
}
