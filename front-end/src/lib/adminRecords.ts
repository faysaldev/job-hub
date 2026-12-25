import type { OpsAction, OpsRecord, RecordKind } from "@/src/redux/features/operations/operationsApi";

type Tone = "secondary" | "success" | "warning" | "destructive" | "brand";
export interface Decision { value: string; label: string; danger?: boolean; effect: string }
export interface AdminSection { title: string; about: string; one: string; statuses?: string[]; search?: string; decisions?: Decision[] }

/** The lists of the admin workspace. The address of each is /admin/<key>. */
export const ADMIN_SECTIONS: Record<RecordKind, AdminSection> = {
  companies: { title: "Companies", one: "company", about: "Check the companies that asked to be verified.", search: "Company name or website", statuses: ["unverified", "pending", "verified", "rejected"], decisions: [
    { value: "verified", label: "Verify the company", effect: "The company gets the verified badge." },
    { value: "rejected", label: "Reject the request", danger: true, effect: "The company does not get the badge. It can ask again." }] },
  jobs: { title: "Jobs", one: "job", about: "Take a job offline when it breaks the rules, or put it back.", search: "Job title or place", statuses: ["draft", "scheduled", "published", "closed", "blocked"], decisions: [
    { value: "blocked", label: "Block the job", danger: true, effect: "Nobody can see it or apply until you put it back." },
    { value: "restored", label: "Put the job back", effect: "It is online again if its last day has not passed." }] },
  users: { title: "Accounts", one: "account", about: "Everyone who signed up. Administrators cannot be suspended here.", search: "Name or email", statuses: ["seeker", "recruiter", "admin", "suspended"], decisions: [
    { value: "suspend", label: "Suspend the account", danger: true, effect: "The person is signed out at once, and their jobs go offline." },
    { value: "restore", label: "Restore the account", effect: "The person can sign in again." }] },
  reports: { title: "Abuse reports", one: "report", about: "What people told you about jobs, companies, reviews and chats.", statuses: ["open", "reviewing", "resolved", "dismissed"], decisions: [
    { value: "resolved", label: "Resolve", effect: "The report is closed as handled." },
    { value: "reviewing", label: "Mark as being checked", effect: "Other administrators see that somebody is on it." },
    { value: "dismissed", label: "Dismiss", effect: "The report is closed without a change." }] },
  reviews: { title: "Company reviews", one: "review", about: "A review is public only after you publish it.", search: "Words in the review", statuses: ["pending", "published", "rejected"], decisions: [
    { value: "published", label: "Publish", effect: "Everyone can read it on the company page." },
    { value: "rejected", label: "Do not publish", danger: true, effect: "Only the author sees it, with your reason." },
    { value: "remove-reply", label: "Remove the company's reply", danger: true, effect: "The review stays, and the reply is deleted." }] },
  support: { title: "Support requests", one: "request", about: "Messages from the contact page. Answer them by email.", search: "Email or subject", statuses: ["open", "in_progress", "resolved"], decisions: [
    { value: "resolved", label: "Resolve", effect: "The request is closed." },
    { value: "in_progress", label: "Mark in progress", effect: "Other administrators see that somebody is on it." },
    { value: "open", label: "Open again", effect: "It goes back to the open requests." }] },
  subscriptions: { title: "Subscriptions", one: "subscription", about: "The plan of each company, and whether it is paid.", statuses: ["active", "past_due", "unpaid", "canceled", "trialing", "incomplete"] },
  invoices: { title: "Invoices", one: "invoice", about: "Payments for plans. You can compare each one with Stripe.", decisions: [
    { value: "reconcile", label: "Compare with Stripe", effect: "This only reads. It changes no payment and no plan." }] },
  "stripe-events": { title: "Stripe events", one: "event", about: "Messages from Stripe. A failed one can be tried again.", statuses: ["processing", "processed", "failed"], decisions: [
    { value: "retry", label: "Try again", effect: "The event is read from Stripe again and handled once." }] },
  audit: { title: "Audit trail", one: "entry", about: "Every decision an administrator made. It cannot be changed." },
};
export const isAdminSection = (value: string): value is RecordKind => Object.hasOwn(ADMIN_SECTIONS, value);

const words = (value: unknown) => typeof value === "string" ? value.replace(/[_-]/g, " ") : "";
export const sentence = (value: unknown) => { const text = words(value); return text && text[0].toUpperCase() + text.slice(1); };
const NAMES: Record<string, string> = { past_due: "Payment late", pending: "Waiting for a check", in_progress: "In progress", reviewing: "Being checked", seeker: "Job seeker", admin: "Administrator", unverified: "Not verified" };
export const statusName = (value: string) => NAMES[value] || sentence(value) || "Unknown";
const TONES: Record<string, Tone> = { verified: "success", paid: "success", published: "success", active: "success", resolved: "success", processed: "success", pending: "warning", open: "warning", past_due: "warning", reviewing: "brand", in_progress: "brand", scheduled: "brand", trialing: "brand",
  rejected: "destructive", blocked: "destructive", suspended: "destructive", unpaid: "destructive", failed: "destructive" };
export const statusTone = (value: string): Tone => TONES[value] || "secondary";
export const dollars = (cents = 0, currency = "usd") => new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(cents / 100);
const companyOf = (row: OpsRecord) => (typeof row.companyId === "object" ? row.companyId?.companyName : "") || "";

export const statusOf = (kind: RecordKind, row: OpsRecord): string => {
  if (kind === "companies") return row.verification?.status || "unverified";
  if (kind === "jobs") return row.moderation?.status === "blocked" ? "blocked" : row.status || "published";
  if (kind === "users") return row.suspendedAt ? "suspended" : row.role || "";
  if (kind === "subscriptions") return row.stripeStatus || "";
  if (kind === "support") return row.status || "open";
  if (kind === "invoices") return row.reversedAt ? "refunded" : "paid";
  return row.status || "";
};
/** The two lines that describe a row in the list. */
export const titleOf = (kind: RecordKind, row: OpsRecord): string => {
  switch (kind) {
    case "companies": return row.companyName || "Company without a name";
    case "jobs": return row.title || "Job without a title";
    case "users": return row.name || row.email || "Account";
    case "reports": return `${sentence(row.category)}: ${words(row.targetKind)}`;
    case "reviews": return `${row.kind === "interview" ? `${row.role || "Job"} interview` : row.title || "Review"} at ${companyOf(row) || "a company"}`;
    case "support": return row.subject || "Support request";
    case "subscriptions": return companyOf(row) || "Company";
    case "invoices": return `${dollars(row.amountPaidCents, row.currency)} from ${companyOf(row) || "a company"}`;
    case "stripe-events": return row.type || row._id;
    case "audit": return `${sentence(row.action?.replace(/\./g, " "))}${row.after ? `: ${words(row.after)}` : ""}`;
  }
};
export const noteOf = (kind: RecordKind, row: OpsRecord): string => {
  switch (kind) {
    case "companies": return row.website || "No website given";
    case "jobs": return `Posted by ${row.author?.name || "a recruiter"}`;
    case "users": return row.email || "";
    case "reports": return row.description || "";
    case "reviews": return (row.kind === "interview" ? row.process : row.pros) || "";
    case "support": return `${row.fullName || "Sender"}, ${row.email || "no email"}`;
    case "subscriptions": return row.snapshot?.name ? `${row.snapshot.name} plan` : "Plan not known";
    case "invoices": return row.stripeInvoiceId || "";
    case "stripe-events": return row.lastError || row._id;
    case "audit": return row.reason || `No reason given for this ${words(row.targetKind)}`;
  }
};
/** Only decisions that would change something, so that none of them ends in an error. */
export const decisionsFor = (kind: RecordKind, row: OpsRecord): Decision[] => {
  const all = ADMIN_SECTIONS[kind].decisions || [], now = statusOf(kind, row);
  if (kind === "companies") return now === "pending" ? all : [];
  if (kind === "jobs") return all.filter(({ value }) => value === (now === "blocked" ? "restored" : "blocked"));
  if (kind === "users") return now === "admin" || row.role === "admin" ? [] : all.filter(({ value }) => value === (now === "suspended" ? "restore" : "suspend"));
  if (kind === "reports") return now === "open" || now === "reviewing" ? all.filter(({ value }) => value !== now) : [];
  if (kind === "reviews") return all.filter(({ value }) => value === "remove-reply" ? !!row.reply : value !== now);
  if (kind === "support") return all.filter(({ value }) => value !== now);
  if (kind === "stripe-events") return now === "failed" ? all : [];
  return all;
};
export const needsReason = (decision?: Decision) => !!decision?.danger;
export const takesReason = (kind: RecordKind) => kind !== "invoices" && kind !== "stripe-events";

export const actionFor = (kind: RecordKind, id: string, decision: string, reason: string): OpsAction | null => {
  const rest = { decision, reason } as never as { decision: never; reason: string };
  switch (kind) {
    case "companies": return { action: "verify-company", companyId: id, ...rest };
    case "jobs": return { action: "moderate-job", jobId: id, ...rest };
    case "users": return { action: "user-access", userId: id, ...rest };
    case "reports": return { action: "review-report", reportId: id, ...rest };
    case "reviews": return { action: "moderate-review", reviewId: id, ...rest };
    case "support": return { action: "support", contactId: id, ...rest };
    case "invoices": return { action: "reconcile-invoice", invoiceId: id };
    case "stripe-events": return { action: "retry-stripe-event", eventId: id };
    default: return null;
  }
};
/** The public page of a record, when it has one. */
export const pageOf = (kind: RecordKind, row: OpsRecord): { href: string; label: string } | null => {
  if (kind === "companies") return { href: `/company/${row._id}`, label: "Open the company page" };
  if (kind === "jobs" && statusOf(kind, row) === "published") return { href: `/job/${row._id}`, label: "Open the job" };
  if (kind === "reports" && row.targetKind === "job") return { href: `/job/${row.targetId}`, label: "Open the job" };
  if (kind === "reports" && row.targetKind === "company") return { href: `/company/${row.targetId}`, label: "Open the company page" };
  if (kind === "reports" && row.chatMessage) return { href: `/events/${row.chatMessage.eventId}`, label: "Open the event" };
  return null;
};
