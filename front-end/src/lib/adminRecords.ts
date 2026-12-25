import type { OpsAction, OpsRecord, RecordKind } from "@/src/redux/features/operations/operationsApi";

type Tone = "secondary" | "success" | "warning" | "destructive" | "brand";
/** One thing an administrator can decide. `send` is the word on the button. */
export interface Decision { value: string; label: string; send: string; danger?: boolean; /** Needs a reason, as everything does that takes something away. */ why?: boolean; note: string }
export interface AdminSection { title: string; about: string; one: string; search?: string; /** The buttons above the list. The first one is where the list opens. */ groups: Array<[value: string, label: string]>; decisions?: Decision[] }

/** The lists of the admin workspace. The address of each is /admin/<key>. */
export const ADMIN_SECTIONS: Record<RecordKind, AdminSection> = {
  users: { title: "Accounts", one: "account", about: "Everyone who signed up. Administrators cannot be suspended here.", search: "Name or email", groups: [["all", "All"], ["seeker", "Job seekers"], ["recruiter", "Recruiters"], ["suspended", "Suspended"]], decisions: [
    { value: "suspend", label: "Suspend the account", send: "Suspend the account", danger: true, note: "The person is signed out at once, and their jobs go offline." },
    { value: "restore", label: "Let the account in again", send: "Let the account in", note: "The person can sign in again." }] },
  companies: { title: "Companies", one: "company", about: "Check the companies that asked for the badge.", search: "Company name or website", groups: [["pending", "To check"], ["verified", "Verified"], ["unverified", "Not verified"], ["all", "All"]], decisions: [
    { value: "verified", label: "Verify the company", send: "Verify", note: "It gets the badge everywhere on JobHub." },
    { value: "rejected", label: "Turn the request down", send: "Turn it down", danger: true, note: "No badge. The company can ask again." }] },
  jobs: { title: "Jobs", one: "job", about: "Take a job offline when it breaks the rules, or put it back.", search: "Job title or place", groups: [["online", "Online"], ["draft", "Drafts"], ["closed", "Closed"], ["blocked", "Blocked"], ["all", "All"]], decisions: [
    { value: "blocked", label: "Block the job", send: "Block this job", danger: true, note: "Nobody can see it or apply until you put it back." },
    { value: "left", label: "Leave it online", send: "Leave it online", note: "The reports are closed without a change." },
    { value: "restored", label: "Put the job back", send: "Put it back", note: "It is online again if its last day has not passed." }] },
  reports: { title: "Abuse reports", one: "report", about: "What people told you about jobs, companies, reviews and chats.", groups: [["open", "Open"], ["reviewing", "Being checked"], ["closed", "Closed"]], decisions: [
    { value: "resolved", label: "Handled", send: "It is handled", note: "The report is closed as handled." },
    { value: "reviewing", label: "Being checked", send: "I am checking this", note: "Other administrators see that somebody is on it." },
    { value: "dismissed", label: "Nothing is wrong", send: "Nothing is wrong", note: "The report is closed without a change." }] },
  reviews: { title: "Company reviews", one: "review", about: "A review is public only after you publish it. The author stays anonymous.", groups: [["pending", "To read"], ["published", "Published"], ["rejected", "Not published"]], decisions: [
    { value: "published", label: "Publish", send: "Publish", note: "Everyone can read it on the company page." },
    { value: "rejected", label: "Ask the author to change it", send: "Send to the author", why: true, note: "They get your reason and can send it again." },
    { value: "closed", label: "Close it for good", send: "Close the review", danger: true, note: "Only the author sees it, with your reason." },
    { value: "remove-reply", label: "Remove the company's reply", send: "Remove the reply", danger: true, note: "The review stays, and the reply is deleted." }] },
  support: { title: "Support requests", one: "request", about: "Messages from the contact page. Answer them by email.", groups: [["open", "Open"], ["in_progress", "In progress"], ["resolved", "Done"]], decisions: [
    { value: "in_progress", label: "In progress", send: "Mark in progress", note: "Other administrators see that somebody is on it." },
    { value: "resolved", label: "Done", send: "Done", note: "The request is closed." },
    { value: "open", label: "Open", send: "Open again", note: "It goes back to the open requests." }] },
  subscriptions: { title: "Subscriptions", one: "subscription", about: "The plan of each company, and whether it is paid.", search: "Company name", groups: [["active", "Active"], ["late", "Payment late"], ["ended", "Ended"]] },
  invoices: { title: "Invoices", one: "invoice", about: "Payments for plans. You can compare each one with Stripe.", groups: [["all", "All"]] },
  "stripe-events": { title: "Stripe events", one: "event", about: "Messages from Stripe. A failed one can be tried again.", groups: [["all", "All"], ["failed", "Failed"], ["processing", "Being handled"], ["processed", "Handled"]] },
  audit: { title: "Audit trail", one: "decision", about: "Every decision an administrator made. It cannot be changed.", search: "Person, company or job", groups: [["all", "All"], ["accounts", "Accounts"], ["jobs", "Jobs"], ["reviews", "Reviews"], ["money", "Money"]] },
};
export const isAdminSection = (value: string): value is RecordKind => Object.hasOwn(ADMIN_SECTIONS, value);
/** The group in the address, or the one where the list opens. */
export const groupOf = (kind: RecordKind, asked: string | null) => { const { groups } = ADMIN_SECTIONS[kind]; return groups.find(([value]) => value === asked)?.[0] ?? groups[0][0]; };

export const sentence = (value?: string) => { const text = (value || "").replace(/[_.-]/g, " ").trim(); return text && text[0].toUpperCase() + text.slice(1); };
export const dollars = (cents = 0, currency = "usd") => new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(cents / 100);
/** For round amounts: "$59" and "$2,418", but "$19.50". */
export const shortDollars = (cents = 0, currency = "usd") => dollars(cents, currency).replace(/\.00$/, "");
export const hostName = (website?: string) => (website || "").replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/.*$/, "");

const STATES: Record<string, [string, Tone]> = {
  "users:active": ["Active", "success"], "users:reported": ["Reported", "warning"], "users:suspended": ["Suspended", "destructive"],
  "companies:pending": ["To check", "warning"], "companies:verified": ["Verified", "success"], "companies:unverified": ["Not verified", "secondary"], "companies:rejected": ["Turned down", "secondary"],
  "jobs:online": ["Online", "success"], "jobs:reported": ["Reported", "warning"], "jobs:promoted": ["Promoted", "brand"], "jobs:draft": ["Draft", "secondary"], "jobs:scheduled": ["Planned", "brand"], "jobs:closed": ["Closed", "secondary"], "jobs:blocked": ["Blocked", "destructive"],
  "reports:open": ["Open", "warning"], "reports:reviewing": ["Being checked", "brand"], "reports:resolved": ["Closed as handled", "secondary"], "reports:dismissed": ["Closed without a change", "secondary"],
  "reviews:pending": ["To read", "warning"], "reviews:published": ["Published", "success"], "reviews:rejected": ["Not published", "secondary"],
  "support:open": ["Open", "warning"], "support:in_progress": ["In progress", "brand"], "support:resolved": ["Done", "success"],
  "subscriptions:active": ["Paid", "success"], "subscriptions:trialing": ["Trying it", "brand"], "subscriptions:past_due": ["Payment late", "warning"], "subscriptions:unpaid": ["Not paid", "destructive"], "subscriptions:canceled": ["Ended", "secondary"], "subscriptions:incomplete_expired": ["Ended", "secondary"], "subscriptions:paused": ["Paused", "secondary"],
  "invoices:paid": ["Paid", "success"], "invoices:returned": ["Given back", "secondary"],
  "stripe-events:processed": ["Handled", "success"], "stripe-events:processing": ["Being handled", "brand"], "stripe-events:failed": ["Failed", "destructive"],
};
const stateKey = (kind: RecordKind, row: OpsRecord): string => {
  if (kind === "users") return row.suspendedAt ? "suspended" : row.reported ? "reported" : "active";
  if (kind === "companies") return row.verification?.status || "unverified";
  if (kind === "jobs") return row.moderation?.status === "blocked" ? "blocked" : row.state || (row.status === "published" ? "online" : row.status || "draft");
  if (kind === "subscriptions") return row.stripeStatus || "";
  if (kind === "invoices") return row.reversedAt ? "returned" : "paid";
  return row.status || (kind === "support" || kind === "reports" ? "open" : "");
};
/** How a record stands, in one or two words, and the colour for it. */
export const stateOf = (kind: RecordKind, row: OpsRecord): [string, Tone] => STATES[`${kind}:${stateKey(kind, row)}`] || [sentence(stateKey(kind, row)) || "Not known", "secondary"];
export const ROLES: Record<string, string> = { seeker: "Job seeker", recruiter: "Recruiter", admin: "Administrator" };
export const WRONG: Record<string, string> = { fraud: "Looks like fraud", harassment: "Rude or threatening", misleading: "Misleading information", spam: "Spam", other: "Something else" };
export const TARGETS: Record<string, string> = { job: "a job post", company: "a company", user: "a person", review: "a review", "event-message": "a chat" };

/** Only decisions that would change something, so that none of them ends in an error. */
export const decisionsFor = (kind: RecordKind, row: OpsRecord): Decision[] => {
  const all = ADMIN_SECTIONS[kind].decisions || [], now = stateKey(kind, row);
  if (kind === "companies") return now === "pending" ? all : [];
  if (kind === "jobs") return all.filter(({ value }) => now === "blocked" ? value === "restored" : value === "blocked" || (value === "left" && now === "reported"));
  if (kind === "users") return row.role === "admin" ? [] : all.filter(({ value }) => value === (now === "suspended" ? "restore" : "suspend"));
  if (kind === "reports") return now === "open" || now === "reviewing" ? all.filter(({ value }) => value !== now) : [];
  if (kind === "reviews") return all.filter(({ value }) => value === "remove-reply" ? !!row.reply : value === "closed" ? !row.moderation?.closed : value !== now);
  return all.filter(({ value }) => value !== now);
};
export const actionFor = (kind: RecordKind, id: string, decision: string, reason: string): OpsAction | null => {
  const rest = { decision, reason } as never as { decision: never; reason: string };
  switch (kind) {
    case "companies": return { action: "verify-company", companyId: id, ...rest };
    case "jobs": return { action: "moderate-job", jobId: id, ...rest };
    case "users": return { action: "user-access", userId: id, ...rest };
    case "reports": return { action: "review-report", reportId: id, ...rest };
    case "reviews": return { action: "moderate-review", reviewId: id, ...rest };
    case "support": return { action: "support", contactId: id, ...rest };
    default: return null;
  }
};

const DONE: Record<string, string> = {
  "company.verification:verified": "Company verified", "company.verification:rejected": "Badge turned down", "job.moderation:blocked": "Job blocked", "job.moderation:left online": "Job left online",
  "user.access:suspended": "Account suspended", "user.access:active": "Account let in again", "user.delete": "Account deleted",
  "report.review:reviewing": "Report being checked", "report.review:resolved": "Report handled", "report.review:dismissed": "Report closed",
  "review.moderation:published": "Review published", "review.moderation:rejected": "Review sent back", "review.moderation:closed": "Review closed", "review.moderation:remove-reply": "Company reply removed",
  "support.status:open": "Request opened again", "support.status:in_progress": "Request in progress", "support.status:resolved": "Request done", "stripe.retry": "Stripe event tried again", "site.appearance": "Look changed",
  "plan.create": "Plan made", "plan.copy": "Plan copied", "plan.edit": "Plan changed", "plan.publish": "Plan on sale", "plan.hide": "Plan taken off sale",
  "event.update": "Event moved", "event.published": "Event published", "event.cancelled": "Event cancelled", "event.ended": "Event ended early", "event.message-removed": "Chat message removed",
};
/** "job.moderation" that ended in "blocked" is "Job blocked". */
export const decisionName = ({ action = "", after = "" }: Pick<OpsRecord, "action" | "after">) => DONE[`${action}:${after}`] || (action === "job.moderation" ? "Job put back" : DONE[action]) || sentence(`${action} ${after}`.slice(0, 80)) || "Decision";
export const decisionAbout = (row: OpsRecord) => row.about || (row.action === "site.appearance" ? "Colours and shapes" : `${sentence(row.targetKind) || "Record"} that was removed`);
