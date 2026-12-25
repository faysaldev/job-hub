"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Megaphone } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogBar, DialogContent, DialogDescription, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { NativeSelect } from "@/src/components/ui/native-select";
import { RadioCards } from "@/src/components/ui/radio-cards";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { counted } from "@/src/lib/stages";
import { useBillingActionMutation } from "@/src/redux/features/billing/billingApi";

const WAYS = { credit: { durationDays: 7, payment: "credit" }, week: { durationDays: 7, payment: "stripe" }, month: { durationDays: 30, payment: "stripe" } } as const;
/** Puts one online job at the top of the list, with a free week from the plan or paid at Stripe. */
export default function PromoteDialog({ jobs, jobId, credits, onClose }: { jobs: Array<{ _id: string; title: string }>; jobId?: string; credits: number; onClose: () => void }) {
  const [job, setJob] = useState(jobId || jobs[0]?._id || ""), [way, setWay] = useState<keyof typeof WAYS>(credits > 0 ? "credit" : "week");
  const [request, { isLoading }] = useBillingActionMutation();
  const run = async () => {
    try {
      const { data } = await request({ action: "sponsor", jobId: job, ...WAYS[way], requestId: crypto.randomUUID() }).unwrap();
      if (data.checkoutUrl) { window.location.assign(data.checkoutUrl); return; }
      toast.success("The job now stands at the top of the list."); onClose();
    } catch (error: unknown) { toast.error(apiErrorMessage(error, "The job was not promoted")); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="content-start gap-5 sm:max-w-140 sm:p-7"><div className="space-y-1 pr-10"><DialogTitle>Promote a job</DialogTitle><DialogDescription>It stands at the top of the list and is clearly marked as promoted.</DialogDescription></div>
    <Field id="promote-job" label="Which job"><NativeSelect id="promote-job" value={job} onChange={(event) => setJob(event.target.value)}>{jobs.map((row) => <option key={row._id} value={row._id}>{row.title}</option>)}</NativeSelect></Field>
    <RadioCards legend="For how long" name="promote-way" value={way} onChange={(value) => setWay(value as keyof typeof WAYS)} options={[...(credits > 0 ? [{ value: "credit", label: "7 days, free", note: `You have ${counted(credits, "free week")} left.` }] : []), { value: "week", label: "7 days for $15", note: "Paid at Stripe" }, { value: "month", label: "30 days for $39", note: "Paid at Stripe" }]} />
    <DialogBar><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={isLoading} disabled={!job} onClick={() => void run()}>{!isLoading && <Megaphone />}{way === "credit" ? "Promote for 7 days" : "Go to payment"}</Button></DialogBar></DialogContent></Dialog>;
}
