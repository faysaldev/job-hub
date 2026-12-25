"use client";
import { useState, type FormEvent } from "react";
import { MoreVertical, Plus } from "lucide-react";
import { toast } from "sonner";
import { Empty, ListState, PageHeader } from "@/src/components/layout/workspaceUi";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogBar, DialogContent, DialogTitle } from "@/src/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/src/components/ui/dropdown-menu";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { Notice } from "@/src/components/ui/notice";
import { Table, TableCell, TableHead, TableRow } from "@/src/components/ui/table";
import { Textarea } from "@/src/components/ui/textarea";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { planPrice } from "@/src/lib/plans";
import { useAdminPlansQuery, useCreateBillingPlanMutation, useManageBillingPlanMutation, type BillingPlan, type PlanLimits } from "@/src/redux/features/billing/billingApi";

const LIMITS: Array<{ name: keyof PlanLimits; label: string; min: number; max: number; required?: boolean }> = [
  { name: "activeJobs", label: "Open jobs", min: 0, max: 100000, required: true }, { name: "teamSeats", label: "People in the team", min: 1, max: 100000, required: true }, { name: "suggestedCandidates", label: "Suggested people per job", min: 0, max: 100000 },
  { name: "talentOffers", label: "Offers to talk a month", min: 0, max: 100000 }, { name: "skillTests", label: "Skill tests a month", min: 0, max: 100000 }, { name: "eventBooths", label: "Event booths a month", min: 0, max: 100000 }, { name: "monthlyCredits", label: "Free weeks of promotion", min: 0, max: 10000, required: true }];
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
      toast.success(plan ? "Saved. Put it on sale when it is ready." : "Plan saved. Put it on sale when it is ready."); onClose();
    } catch (error: unknown) { toast.error(problem(error, "The plan was not saved")); }
  };
  const fresh = !!plan && (plan.published || plan.isCurrent), used = plan?.companies || 0;
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent aria-describedby={undefined} className="content-start sm:max-w-180 sm:p-7"><form onSubmit={submit} className="flex min-w-0 flex-col gap-5"><DialogTitle className="pr-12">{plan ? `Edit ${plan.name}` : "New plan"}</DialogTitle>
    <Notice>{!plan ? "Nobody can buy it before you put it on sale." : fresh ? `Saving makes version ${plan.version + 1}.${used ? ` ${used === 1 ? "The company" : `The ${used} companies`} on version ${plan.version} ${used === 1 ? "keeps its" : "keep their"} price and limits.` : ""} It is sold after you put it on sale.` : "This version is a draft. Nobody can buy it yet."}</Notice>
    <div className="grid gap-4 sm:grid-cols-3"><Field id="plan-name" label="Name"><Input id="plan-name" name="name" required maxLength={80} defaultValue={plan?.name} /></Field><Field id="plan-price" label="Price a month, in dollars"><Input id="plan-price" name="price" type="number" min={0} max={100000} step="0.01" required={!custom} disabled={custom} defaultValue={plan?.priceCents == null ? "" : plan.priceCents / 100} /></Field>
      <Field id="plan-about" label="Short text"><Input id="plan-about" name="description" maxLength={500} defaultValue={plan?.description} /></Field></div>
    <label className="flex cursor-pointer items-center gap-2.5 text-field font-medium text-ink"><input type="checkbox" checked={custom} onChange={(event) => setCustom(event.target.checked)} className="size-5 shrink-0 accent-brand" />No fixed price, it is agreed with each company</label>
    {!plan && <Field id="plan-key" label="Short key" hint="Small letters, numbers and hyphens. It cannot be changed later."><Input id="plan-key" name="key" required maxLength={40} pattern="[a-z][a-z0-9\-]{1,39}" title="Start with a small letter, then small letters, numbers or hyphens" /></Field>}
    <h3 className="text-base font-bold text-ink">Limits</h3>
    <div className="grid gap-4 sm:grid-cols-3">{LIMITS.map(({ name, label, min, max, required }) => <Field key={name} id={`plan-${name}`} label={label}><Input id={`plan-${name}`} name={name} type="number" inputMode="numeric" min={min} max={max} required={required} placeholder={required ? undefined : "Usual amount"} defaultValue={(plan?.limits || START)[name] ?? ""} /></Field>)}</div>
    <Field id="plan-features" label="More points for the price page" hint="One on each line."><Textarea id="plan-features" name="features" rows={2} maxLength={3000} defaultValue={plan?.features.join("\n")} /></Field>
    <DialogBar><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button loading={creating || saving}>{!plan ? "Save plan" : fresh ? `Save as version ${plan.version + 1}` : "Save the draft"}</Button></DialogBar></form></DialogContent></Dialog>;
}
function CopyDialog({ plan, onClose }: { plan: BillingPlan; onClose: () => void }) {
  const [manage, { isLoading }] = useManageBillingPlanMutation();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    try { await manage({ id: plan._id!, body: { action: "duplicate", newKey: String(form.get("key")), newName: String(form.get("name")).trim() } }).unwrap(); toast.success("Copy saved as a draft"); onClose(); }
    catch (error: unknown) { toast.error(problem(error, "The plan was not copied")); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent aria-describedby={undefined} className="content-start sm:max-w-130 sm:p-7"><form onSubmit={submit} className="flex min-w-0 flex-col gap-5"><DialogTitle className="pr-12">Copy {plan.name}</DialogTitle><Notice>The copy is a plan of its own. Nobody can buy it before you put it on sale.</Notice>
    <Field id="copy-name" label="Name"><Input id="copy-name" name="name" required maxLength={80} pattern=".*\S.*" /></Field><Field id="copy-key" label="Short key" hint="Small letters, numbers and hyphens."><Input id="copy-key" name="key" required maxLength={40} pattern="[a-z][a-z0-9\-]{1,39}" title="Start with a small letter, then small letters, numbers or hyphens" /></Field>
    <DialogBar><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button loading={isLoading}>Copy plan</Button></DialogBar></form></DialogContent></Dialog>;
}
const amount = (value: number) => value >= 100000 ? "No limit" : value.toLocaleString("en-US");
/** One row for each plan: its newest version, and the older ones that companies still have. */
const shown = (plans: BillingPlan[]) => { const newest = (plan: BillingPlan) => !plans.some((other) => other.key === plan.key && other.version > plan.version), sale = (plan: BillingPlan) => plan.published && plan.isCurrent;
  return plans.filter((plan) => newest(plan) || sale(plan) || plan.companies).map((plan) => ({ ...plan, newest: newest(plan), live: sale(plan) })).sort((a, b) => Number(plans.some((plan) => plan.key === b.key && sale(plan))) - Number(plans.some((plan) => plan.key === a.key && sale(plan))) || (a.priceCents ?? Infinity) - (b.priceCents ?? Infinity) || a.key.localeCompare(b.key) || b.version - a.version); };

export default function AdminPlanManager() {
  const { data, isLoading, isError, refetch } = useAdminPlansQuery();
  const [manage, { isLoading: saving }] = useManageBillingPlanMutation();
  const [editing, setEditing] = useState<BillingPlan | "new" | null>(null), [copying, setCopying] = useState<BillingPlan | null>(null);
  const plans = data?.data.plans || [];
  const run = async (plan: BillingPlan, action: "publish" | "hide") => {
    if (!plan._id || !await confirmAction(action === "publish" ? { title: `Put version ${plan.version} of ${plan.name} on sale?`, description: "Companies can buy it straight away. It replaces the version that is on sale now.", confirmLabel: "Put on sale" }
      : { title: `Take ${plan.name} off sale?`, description: "Nobody new can buy it. Companies that already have it keep it.", confirmLabel: "Take off sale" })) return;
    try { await manage({ id: plan._id, body: { action } }).unwrap(); toast.success(action === "publish" ? "Plan is on sale" : "Plan is no longer sold"); } catch (error: unknown) { toast.error(problem(error, "The plan was not changed")); }
  };
  return <div className="flex flex-col gap-6">
    <PageHeader title="Plans" action={<Button onClick={() => setEditing("new")}><Plus />New plan</Button>}>What companies can buy. A change becomes a new version, and companies that pay keep theirs.</PageHeader>
    <ListState loading={isLoading} error={isError} retry={() => void refetch()} what="plans" />
    {data && !plans.length && <Empty>No plans yet. Add one to start selling.</Empty>}
    {plans.length > 0 && <Table label="Plans" className="min-w-230"><thead><tr><TableHead className="w-[24%]">Plan</TableHead>{["A month", "Open jobs", "Team", "Companies"].map((name) => <TableHead key={name} className="text-right">{name}</TableHead>)}<TableHead>State</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></tr></thead>
      <tbody>{shown(plans).map((plan) => { const { live, newest } = plan, name = `${plan.name}, version ${plan.version}`; return <TableRow key={plan._id || plan.key}>
        <TableCell><p className="text-field leading-snug font-bold wrap-break-word">{plan.name}</p><p className="text-note text-ink-soft">Version {plan.version}</p></TableCell>{[plan.priceCents === null ? "Own price" : planPrice(plan), amount(plan.limits.activeJobs), amount(plan.limits.teamSeats), (plan.companies || 0).toLocaleString("en-US")].map((text, index) => <TableCell key={index} className="text-right whitespace-nowrap tabular-nums">{text}</TableCell>)}
        <TableCell><Badge variant={live ? "success" : "secondary"}>{live ? "On sale" : !newest ? "Old version" : plan.isCurrent ? "Not on sale" : "Draft"}</Badge></TableCell>
        <TableCell>{plan._id && newest && <div className="flex justify-end gap-2"><Button variant="outline" aria-label={`Edit ${name}`} onClick={() => setEditing(plan)}>Edit</Button>
          <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label={`More for ${name}`} disabled={saving}><MoreVertical /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
            {!live && <DropdownMenuItem onSelect={() => void run(plan, "publish")}>Put on sale</DropdownMenuItem>}<DropdownMenuItem onSelect={() => setCopying(plan)}>Copy</DropdownMenuItem>{live && plan.key !== "free" && <DropdownMenuItem variant="destructive" onSelect={() => void run(plan, "hide")}>Take off sale</DropdownMenuItem>}</DropdownMenuContent></DropdownMenu></div>}</TableCell></TableRow>; })}</tbody></Table>}
    {editing && <PlanDialog plan={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}{copying && <CopyDialog plan={copying} onClose={() => setCopying(null)} />}
  </div>;
}
