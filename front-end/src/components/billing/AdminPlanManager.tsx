"use client";
import { useState, type FormEvent } from "react";
import { MoreVertical, Plus } from "lucide-react";
import { toast } from "sonner";
import { Empty, ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/src/components/ui/dropdown-menu";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { Textarea } from "@/src/components/ui/textarea";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { limitText, planPrice } from "@/src/lib/plans";
import { useAdminPlansQuery, useCreateBillingPlanMutation, useManageBillingPlanMutation, type BillingPlan, type PlanLimits } from "@/src/redux/features/billing/billingApi";

const LIMITS: Array<{ name: keyof PlanLimits; label: string; min: number; max: number; required?: boolean }> = [
  { name: "activeJobs", label: "Open jobs at once", min: 0, max: 100000, required: true }, { name: "teamSeats", label: "People in the team", min: 1, max: 100000, required: true },
  { name: "monthlyCredits", label: "Sponsoring credits a month", min: 0, max: 10000, required: true }, { name: "suggestedCandidates", label: "Suggested candidates per job", min: 0, max: 100000 },
  { name: "skillTests", label: "Skill tests a month", min: 0, max: 100000 }, { name: "talentOffers", label: "Offers to talk a month", min: 0, max: 100000 }, { name: "eventBooths", label: "Event booths a month", min: 0, max: 100000 }];
const START: Partial<PlanLimits> = { activeJobs: 5, teamSeats: 1, monthlyCredits: 0, suggestedCandidates: 50, skillTests: 100, talentOffers: 50, eventBooths: 5 };
const problem = (error: unknown, fallback: string) => Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, fallback);

function PlanDialog({ plan, onClose }: { plan?: BillingPlan; onClose: () => void }) {
  const [create, { isLoading: creating }] = useCreateBillingPlanMutation(), [manage, { isLoading: saving }] = useManageBillingPlanMutation();
  const [custom, setCustom] = useState(!!plan?.enterprise);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget), text = (name: string) => String(form.get(name) || "").trim();
    const limits = Object.fromEntries(LIMITS.flatMap(({ name }) => text(name) === "" ? [] : [[name, Number(text(name))]])) as unknown as PlanLimits;
    const values = { name: text("name"), description: text("description"), priceCents: custom ? null : Math.round(Number(text("price")) * 100), enterprise: custom, limits, features: text("features").split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 20) };
    try {
      if (plan?._id) await manage({ id: plan._id, body: { action: "edit", changes: values } }).unwrap(); else await create({ key: text("key"), ...values }).unwrap();
      toast.success(plan ? "New version saved. Publish it when it is ready." : "Plan saved. Publish it when it is ready."); onClose();
    } catch (error: unknown) { toast.error(problem(error, "The plan was not saved")); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="sm:max-w-2xl">
    <DialogHeader><DialogTitle>{plan ? `Edit ${plan.name}` : "New plan"}</DialogTitle><DialogDescription>{plan ? "Companies that already pay keep what they bought. Your changes become a new version." : "Nobody can buy it before you publish it."}</DialogDescription></DialogHeader>
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field id="plan-name" label="Name" required className={plan ? "sm:col-span-2" : ""}><Input id="plan-name" name="name" required maxLength={80} defaultValue={plan?.name} /></Field>
      {!plan && <Field id="plan-key" label="Short key" required hint="Small letters, numbers and hyphens. It cannot be changed later."><Input id="plan-key" name="key" required maxLength={40} pattern="[a-z][a-z0-9\-]{1,39}" title="Start with a small letter, then small letters, numbers or hyphens" /></Field>}
      <Field id="plan-about" label="Description" className="sm:col-span-2"><Textarea id="plan-about" name="description" rows={2} maxLength={500} defaultValue={plan?.description} /></Field>
      <Field id="plan-price" label="Price a month, in dollars" required={!custom}><Input id="plan-price" name="price" type="number" min={0} max={100000} step="0.01" required={!custom} disabled={custom} defaultValue={plan?.priceCents == null ? "" : plan.priceCents / 100} /></Field>
      <label className="flex items-center gap-2.5 self-end pb-3 text-sm font-medium text-ink"><input type="checkbox" checked={custom} onChange={(event) => setCustom(event.target.checked)} />Price agreed with each company</label>
      {LIMITS.map(({ name, label, min, max, required }) => <Field key={name} id={`plan-${name}`} label={label} required={required}><Input id={`plan-${name}`} name={name} type="number" min={min} max={max} required={required} placeholder={required ? undefined : "Standard amount"} defaultValue={(plan?.limits || START)[name] ?? ""} /></Field>)}
      <Field id="plan-features" label="Extra points on the price page" hint="One on each line." className="sm:col-span-2"><Textarea id="plan-features" name="features" rows={3} maxLength={3000} defaultValue={plan?.features.join("\n")} /></Field>
      <DialogFooter className="sm:col-span-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" loading={creating || saving}>{plan ? "Save new version" : "Save plan"}</Button></DialogFooter>
    </form></DialogContent></Dialog>;
}
function CopyDialog({ plan, onClose }: { plan: BillingPlan; onClose: () => void }) {
  const [manage, { isLoading }] = useManageBillingPlanMutation();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    try { await manage({ id: plan._id!, body: { action: "duplicate", newKey: String(form.get("key")), newName: String(form.get("name")).trim() } }).unwrap(); toast.success("Copy saved as a draft"); onClose(); }
    catch (error: unknown) { toast.error(problem(error, "The plan was not copied")); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Copy {plan.name}</DialogTitle><DialogDescription>The copy is a separate plan. Nobody can buy it before you publish it.</DialogDescription></DialogHeader>
    <form onSubmit={submit} className="grid gap-4"><Field id="copy-name" label="Name" required><Input id="copy-name" name="name" required maxLength={80} pattern=".*\S.*" /></Field>
      <Field id="copy-key" label="Short key" required hint="Small letters, numbers and hyphens."><Input id="copy-key" name="key" required maxLength={40} pattern="[a-z][a-z0-9\-]{1,39}" title="Start with a small letter, then small letters, numbers or hyphens" /></Field>
      <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" loading={isLoading}>Copy plan</Button></DialogFooter></form></DialogContent></Dialog>;
}

export default function AdminPlanManager() {
  const { data, isLoading, isError, refetch } = useAdminPlansQuery();
  const [manage, { isLoading: saving }] = useManageBillingPlanMutation();
  const [editing, setEditing] = useState<BillingPlan | "new" | null>(null), [copying, setCopying] = useState<BillingPlan | null>(null);
  const plans = data?.data.plans || [];
  const run = async (plan: BillingPlan, action: "publish" | "hide") => {
    if (!plan._id || !await confirmAction(action === "publish" ? { title: `Publish version ${plan.version} of ${plan.name}?`, description: "Companies can buy it straight away. It replaces the version that is on sale now.", confirmLabel: "Publish" }
      : { title: `Stop selling ${plan.name}?`, description: "Nobody new can buy it. Companies that already have it keep it.", confirmLabel: "Stop selling" })) return;
    try { await manage({ id: plan._id, body: { action } }).unwrap(); toast.success(action === "publish" ? "Plan is on sale" : "Plan is no longer sold"); } catch (error: unknown) { toast.error(problem(error, "The plan was not changed")); }
  };
  return <div className="space-y-6">
    <PageHeader kicker="Administration" title="Plans" action={<Button onClick={() => setEditing("new")}><Plus />New plan</Button>}>What companies can buy. A change becomes a new version, and paying companies keep theirs.</PageHeader>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="plans" />
    {data && !plans.length && <Empty>No plans yet. Add one to start selling.</Empty>}
    {plans.length > 0 && <Table label="Plans"><thead><tr><TableHead>Plan</TableHead><TableHead>Price</TableHead><TableHead>Open jobs</TableHead><TableHead>Team</TableHead><TableHead>Credits</TableHead><TableHead>Status</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></tr></thead>
      <tbody>{plans.map((plan) => { const live = plan.published && plan.isCurrent, name = `${plan.name}, version ${plan.version}`; return <TableRow key={plan._id || plan.key}>
        <TableCell className="min-w-40"><p className="font-medium text-ink">{plan.name}</p><p className="text-ink-soft">Version {plan.version}</p></TableCell><TableCell className="whitespace-nowrap">{planPrice(plan)}{plan.priceCents ? " a month" : ""}</TableCell>
        <TableCell>{limitText(plan.limits.activeJobs)}</TableCell><TableCell>{limitText(plan.limits.teamSeats)}</TableCell><TableCell>{limitText(plan.limits.monthlyCredits)}</TableCell>
        <TableCell><Badge variant={live ? "success" : "secondary"}>{live ? "On sale" : plan.isCurrent ? "Not sold" : "Draft or old"}</Badge></TableCell>
        <TableCell>{plan._id && <div className="flex justify-end gap-2"><Button variant="outline" size="sm" aria-label={`Edit ${name}`} onClick={() => setEditing(plan)}>Edit</Button>
          <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`More actions for ${name}`} disabled={saving}><MoreVertical /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
            {!live && <DropdownMenuItem onSelect={() => void run(plan, "publish")}>Publish</DropdownMenuItem>}{live && plan.key !== "free" && <DropdownMenuItem onSelect={() => void run(plan, "hide")}>Stop selling</DropdownMenuItem>}<DropdownMenuItem onSelect={() => setCopying(plan)}>Copy</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>}</TableCell></TableRow>; })}</tbody></Table>}
    {editing && <PlanDialog plan={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}{copying && <CopyDialog plan={copying} onClose={() => setCopying(null)} />}
  </div>;
}
