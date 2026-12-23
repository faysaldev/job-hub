"use client";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ui } from "@/src/components/layout/workspaceUi";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import type { WorkspaceJob } from "@/src/redux/features/jobs/jobsApi";
import { PAY_PERIODS, useSendOfferMutation, type OfferPay } from "@/src/redux/features/talent/talentApi";
/** Starts from the chosen job, so its pay does not have to be typed again. */
export default function OfferForm({ talentId, job, onClose }: { talentId: string; job?: WorkspaceJob; onClose: () => void }) {
  const [form, setForm] = useState({ title: job?.title || "", salaryMin: String(job?.salaryMin || ""), salaryMax: String(job?.salaryMax || ""), currency: job?.salaryCurrency || "USD", period: (job?.salaryPeriod || "yearly") as OfferPay["period"], message: "" });
  const [send, { isLoading }] = useSendOfferMutation();
  const field = (name: keyof typeof form) => ({ className: ui.input, required: true, value: form[name], onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }) });
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try { await send({ ...form, talentId, ...(job ? { jobId: job._id } : {}), currency: form.currency.toUpperCase(), salaryMin: Number(form.salaryMin), salaryMax: Number(form.salaryMax) }).unwrap(); toast.success("Offer sent. You will hear when they answer."); onClose(); }
    catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "The offer was not sent")); }
  };
  return <form onSubmit={submit} className="mt-4 space-y-3 rounded-lg bg-slate-50 p-4" aria-label="Offer to talk"><label className={ui.label}>Role<input minLength={3} maxLength={120} {...field("title")} /></label>
    <div className="grid gap-3 sm:grid-cols-4"><label className={ui.label}>Pay from<input type="number" min={1} step="any" {...field("salaryMin")} /></label><label className={ui.label}>Pay to<input type="number" min={1} step="any" {...field("salaryMax")} /></label>
      <label className={ui.label}>Currency<input maxLength={3} pattern="[A-Za-z]{3}" {...field("currency")} /></label><label className={ui.label}>Paid<select {...field("period")}>{PAY_PERIODS.map((period) => <option key={period}>{period}</option>)}</select></label></div>
    <label className={ui.label}>Message<textarea rows={4} minLength={20} maxLength={2000} placeholder="Why this role could suit them, and what happens next" {...field("message")} /></label>
    <div className="flex gap-2"><button className={ui.primary} disabled={isLoading}>{isLoading ? "Sending…" : "Send offer"}</button><button type="button" className={ui.secondary} onClick={onClose}>Cancel</button></div></form>;
}
