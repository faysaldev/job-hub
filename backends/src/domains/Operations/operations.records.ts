import { Types } from "mongoose";
import { checkText } from "../../lib/textCheck";
import { escapeRegex } from "../../lib/query";
import { toCsv } from "../../lib/csv";
import { AppError } from "../../lib/errors";
import Application from "../Applications/application.model";
import BillingAccount from "../Billing/billing.account.model";
import { currentEntitlement } from "../Billing/billing.entitlements";
import BillingInvoice from "../Billing/billing.invoice.model";
import BillingPlan from "../Billing/billing.plan.model";
import StripeEvent from "../Billing/billing.webhook.model";
import CompanyMember from "../Company/company.member.model";
import Company from "../Company/company.model";
import HiringEvent, { EventMessage } from "../Events/event.model";
import Contact from "../Generals/contact.model";
import { jobOwnerFilter, publicJobFilter } from "../Jobs/job.lifecycle";
import Job from "../Jobs/job.model";
import Review from "../Reviews/review.model";
import { authorEvidence } from "../Reviews/review.services";
import User from "../User/user.model";
import Audit from "./operations.audit.model";
import Report from "./operations.report.model";
import type { RecordsQuery } from "./operations.validation";

const DAY = 86_400_000, PENDING = ["open", "reviewing"];
type Filter = Record<string, unknown>;
type Id = Types.ObjectId;
const alive = { isDeleted: { $ne: true } };
const openJobs = (now: Date) => ({ ...publicJobFilter(now) }) as Filter;

/** The buttons above each list. The first one is where a list opens. */
const groupsOf = (now: Date): Record<Exclude<RecordsQuery["kind"], "reports">, Record<string, Filter>> => ({
  users: { all: {}, seeker: { role: "seeker" }, recruiter: { role: "recruiter" }, suspended: { suspendedAt: { $exists: true } } },
  companies: { pending: { "verification.status": "pending" }, verified: { "verification.status": "verified" }, unverified: { "verification.status": { $nin: ["pending", "verified"] } }, all: {} },
  jobs: { online: openJobs(now), draft: { status: { $in: ["draft", "scheduled"] }, "moderation.status": { $ne: "blocked" } },
    closed: { status: { $nin: ["draft", "scheduled"] }, "moderation.status": { $ne: "blocked" }, $nor: [openJobs(now)] }, blocked: { "moderation.status": "blocked" }, all: {} },
  reviews: { pending: { status: "pending" }, published: { status: "published" }, rejected: { status: "rejected" } },
  support: { open: { status: { $in: [null, "open"] } }, in_progress: { status: "in_progress" }, resolved: { status: "resolved" } },
  subscriptions: { active: { stripeStatus: { $in: ["active", "trialing"] } }, late: { stripeStatus: { $in: ["past_due", "unpaid"] } }, ended: { stripeStatus: { $in: ["canceled", "incomplete_expired", "paused"] } } },
  invoices: { all: {} },
  "stripe-events": { all: {}, failed: { status: "failed" }, processing: { status: "processing" }, processed: { status: "processed" } },
  audit: { all: {}, accounts: { targetKind: { $in: ["user", "company"] } }, jobs: { targetKind: "job" }, reviews: { targetKind: "review" }, money: { targetKind: { $in: ["plan", "stripe-event"] } } },
});

/** Everything that open reports point at, by kind, so that lists can mark it. */
const reportedItems = async () => {
  const rows = await Report.aggregate<{ _id: { kind: string; id: Id } }>([{ $match: { status: { $in: PENDING } } }, { $group: { _id: { kind: "$targetKind", id: "$targetId" } } }, { $limit: 2000 }]);
  const of = (kind: string) => rows.filter((row) => row._id.kind === kind).map((row) => row._id.id);
  return { users: of("user"), jobs: of("job"), companies: of("company") };
};
const has = (ids: unknown[], id: unknown) => ids.some((one) => String(one) === String(id));
type JobRow = { status?: string; isActive?: boolean; moderation?: { status?: string }; ownerUnavailable?: boolean; applicationDeadline?: Date; sponsoredUntil?: Date };
/** One word for how a job stands now. */
const jobState = (job: JobRow, reported: boolean, now: Date) => job.moderation?.status === "blocked" ? "blocked" : job.status === "draft" || job.status === "scheduled" ? job.status
  : !(job.isActive && !job.ownerUnavailable && job.applicationDeadline && job.applicationDeadline > now) ? "closed" : reported ? "reported" : job.sponsoredUntil && job.sponsoredUntil > now ? "promoted" : "online";

/** What an audit entry or report is about, by name. The kind and ID alone tell a person nothing. */
export const namesOf = async (rows: Array<{ targetKind: string; targetId: unknown }>) => {
  const ids = (kind: string) => rows.filter((row) => row.targetKind === kind && Types.ObjectId.isValid(String(row.targetId))).map((row) => new Types.ObjectId(String(row.targetId)));
  const [users, companies, jobs, reviews, contacts, plans, events, reports, stripe] = await Promise.all([
    User.find({ _id: { $in: ids("user") } }).select("name email").lean(), Company.find({ _id: { $in: ids("company") } }).select("companyName").lean(), Job.find({ _id: { $in: ids("job") } }).select("title").lean(),
    Review.find({ _id: { $in: ids("review") } }).select("companyId").populate("companyId", "companyName").lean(), Contact.find({ _id: { $in: ids("contact") } }).select("subject").lean(),
    BillingPlan.find({ _id: { $in: ids("plan") } }).select("name version").lean(), HiringEvent.find({ _id: { $in: ids("event") } }).select("title").lean(), Report.find({ _id: { $in: ids("report") } }).select("targetKind targetId").lean(),
    StripeEvent.find({ _id: { $in: rows.filter((row) => row.targetKind === "stripe-event").map((row) => String(row.targetId)) } }).select("type").lean()]);
  const names = new Map<string, string>(), add = (kind: string, id: unknown, name?: string | null) => { if (name) names.set(`${kind}:${id}`, name); };
  users.forEach((row) => add("user", row._id, row.name || row.email)); companies.forEach((row) => add("company", row._id, row.companyName)); jobs.forEach((row) => add("job", row._id, row.title));
  reviews.forEach((row) => add("review", row._id, (row.companyId as unknown as { companyName?: string } | null)?.companyName)); contacts.forEach((row) => add("contact", row._id, row.subject));
  plans.forEach((row) => add("plan", row._id, `${row.name}, version ${row.version}`)); events.forEach((row) => add("event", row._id, row.title)); stripe.forEach((row) => add("stripe-event", row._id, row.type));
  if (reports.length) { const about = await namesOf(reports.map((row) => ({ targetKind: row.targetKind, targetId: row.targetId }))); reports.forEach((row) => add("report", row._id, about.get(`${row.targetKind}:${row.targetId}`))); }
  return names;
};
type AuditRow = { _id: Id; actorId: { name?: string } | null; action: string; targetKind: string; targetId: string; before?: string; after?: string; reason?: string; createdAt: Date };
const auditRows = async (filter: Filter, skip: number, limit: number) => {
  const rows = await Audit.find(filter).select("actorId action targetKind targetId before after reason createdAt").populate("actorId", "name").sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean() as unknown as AuditRow[];
  const names = await namesOf(rows);
  return rows.map(({ actorId, ...row }) => ({ ...row, actor: actorId?.name || "Former administrator", about: names.get(`${row.targetKind}:${row.targetId}`) }));
};
/** Finds people, companies and jobs by name, and the reviews of those companies. */
const auditSearch = async (like: RegExp): Promise<Filter> => {
  const few = { limit: 200 };
  const [users, companies, jobs] = await Promise.all([User.find({ $or: [{ name: like }, { email: like }] }, "_id", few).lean(), Company.find({ companyName: like }, "_id", few).lean(), Job.find({ title: like }, "_id", few).lean()]);
  const reviews = companies.length ? await Review.find({ companyId: { $in: companies.map((row) => row._id) } }, "_id", few).lean() : [];
  return { $or: [{ reason: like }, { actorId: { $in: users.map((row) => row._id) } }, { targetId: { $in: [...users, ...companies, ...jobs, ...reviews].map((row) => String(row._id)) } }] };
};

/** Several people can report the same thing, so reports are shown by what they are about. */
const reportList = async (status: string, skip: number, limit: number) => {
  const states: Record<string, string[]> = { open: ["open"], reviewing: ["reviewing"], closed: ["resolved", "dismissed"] };
  const grouped = { $group: { _id: { kind: "$targetKind", id: "$targetId", status: "$status" }, reportId: { $first: "$_id" }, categories: { $addToSet: "$category" }, category: { $first: "$category" }, count: { $sum: 1 }, texts: { $push: "$description" },
    createdAt: { $first: "$createdAt" }, reviewedAt: { $max: "$reviewedAt" }, reviewerId: { $first: "$reviewerId" }, resolutionNote: { $first: "$resolutionNote" } } };
  const list = async (match: string[], sort: "createdAt" | "reviewedAt", from: number, most: number) => {
    const [found] = await Report.aggregate([{ $match: { status: { $in: match } } }, { $sort: { createdAt: -1 } }, grouped, { $sort: { [sort]: -1, reportId: -1 } }, { $facet: { rows: [{ $skip: from }, { $limit: most }], all: [{ $count: "total" }] } }]);
    return { rows: found.rows as any[], total: (found.all[0]?.total || 0) as number };
  };
  const [shown, open, reviewing, closed] = await Promise.all([list(states[status] || states.open, status === "closed" ? "reviewedAt" : "createdAt", skip, limit), list(states.open, "createdAt", 0, 1), list(states.reviewing, "createdAt", 0, 5), list(states.closed, "reviewedAt", 0, 5)]);
  const all = [...shown.rows, ...reviewing.rows, ...closed.rows], of = (kind: string) => all.filter((row) => row._id.kind === kind).map((row) => row._id.id);
  const [names, jobs, reviews, companies, messages, staff] = await Promise.all([namesOf(all.map((row) => ({ targetKind: row._id.kind, targetId: row._id.id }))),
    Job.find({ _id: { $in: of("job") } }).select("author companyId createdAt publishedAt moderation").populate("company", "companyName").populate("author", "name").lean(),
    Review.find({ _id: { $in: of("review") } }).select("title role pros process status").lean(), Company.find({ _id: { $in: of("company") } }).select("userId website companyLogo").lean(),
    EventMessage.find({ _id: { $in: of("event-message") } }).select("text name eventId hiddenBy").lean(), User.find({ _id: { $in: all.map((row) => row.reviewerId).filter(Boolean) } }).select("name").lean()]);
  const find = <T extends { _id: unknown }>(rows: T[], id: unknown) => rows.find((row) => String(row._id) === String(id));
  const one = ({ _id: { kind, id, status: state }, reportId, texts, reviewerId, ...row }: any) => {
    const job = kind === "job" ? find(jobs, id) as any : undefined, review = kind === "review" ? find(reviews, id) : undefined, company = kind === "company" ? find(companies, id) : undefined, message = kind === "event-message" ? find(messages, id) : undefined;
    return { ...row, _id: reportId, status: state, targetKind: kind, targetId: id, description: texts[0], texts: texts.slice(0, 5), reviewer: find(staff, reviewerId)?.name,
      target: { name: names.get(`${kind}:${id}`), ...(job ? { note: job.company?.companyName || job.author?.name, date: job.publishedAt || job.createdAt, ownerId: job.author?._id, blocked: job.moderation?.status === "blocked" } : {}),
        ...(review ? { note: review.title || review.role, text: review.pros || review.process, status: review.status } : {}), ...(company ? { note: company.website, ownerId: company.userId, logo: company.companyLogo } : {}) },
      ...(message ? { chatMessage: { text: message.text, name: message.name, eventId: message.eventId, removed: !!message.hiddenBy } } : {}) };
  };
  return { rows: shown.rows.map(one), total: shown.total, counts: { open: open.total, reviewing: reviewing.total, closed: closed.total }, extra: { beingChecked: reviewing.rows.map(one), lately: closed.rows.filter((row) => Date.now() - new Date(row.reviewedAt || row.createdAt).getTime() < 7 * DAY).map(one) } };
};

/** Money that came in and went back in the last 30 days. */
const invoiceTotals = async (now = new Date()) => {
  const since = new Date(now.getTime() - 30 * DAY), dollars = { $sum: { $cond: [{ $eq: ["$currency", "usd"] }, "$amountPaidCents", 0] } };
  const [[paid], [back]] = await Promise.all([BillingInvoice.aggregate([{ $match: { paidAt: { $gte: since }, reversedAt: { $exists: false } } }, { $group: { _id: null, cents: dollars, count: { $sum: 1 } } }]),
    BillingInvoice.aggregate([{ $match: { reversedAt: { $gte: since } } }, { $group: { _id: null, cents: dollars, count: { $sum: 1 } } }])]);
  return { paidCents: paid?.cents || 0, paid: paid?.count || 0, returnedCents: back?.cents || 0, returned: back?.count || 0 };
};
const COMPANY = "companyName companyLogo industries";

/** No client-selected collections, sort operators, or unbounded result sets. */
export async function adminRecords(query: RecordsQuery) {
  const skip = (query.page - 1) * query.limit, now = new Date(), like = query.search ? new RegExp(escapeRegex(query.search, 80), "i") : null;
  const answer = (records: unknown[], total: number, counts: Record<string, number>, extra?: object) =>
    ({ kind: query.kind, records, counts, ...(extra ? { extra } : {}), pagination: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) } });
  if (query.kind === "reports") {
    if (query.status && !["open", "reviewing", "closed"].includes(query.status)) throw new AppError("Invalid status filter", 400);
    const { rows, total, counts, extra } = await reportList(query.status || "open", skip, query.limit);
    return answer(rows, total, counts, extra);
  }
  const groups = groupsOf(now)[query.kind], name = query.status || (groups.all ? "all" : Object.keys(groups)[0]), group = groups[name];
  if (!Object.hasOwn(groups, name)) throw new AppError("Invalid status filter", 400);
  const model = { users: User, companies: Company, jobs: Job, reviews: Review, support: Contact, subscriptions: BillingAccount, invoices: BillingInvoice, "stripe-events": StripeEvent, audit: Audit }[query.kind] as typeof User;
  const base: Filter = query.kind === "users" || query.kind === "jobs" ? alive : query.kind === "subscriptions" ? { stripeStatus: { $exists: true } } : {};
  let search: Filter = {};
  if (like) switch (query.kind) {
    case "users": search = { $or: [{ email: like }, { name: like }] }; break;
    case "companies": search = { $or: [{ companyName: like }, { website: like }] }; break;
    case "jobs": search = { $or: [{ title: like }, { location: like }] }; break;
    case "reviews": search = { $or: [{ title: like }, { role: like }, { pros: like }, { cons: like }, { process: like }] }; break;
    case "support": search = { $or: [{ email: like }, { subject: like }, { fullName: like }] }; break;
    case "subscriptions": search = { companyId: { $in: await Company.distinct("_id", { companyName: like }) } }; break;
    case "audit": search = await auditSearch(like); break;
  }
  const filter: Filter = { $and: [base, group, search] };
  const [total, ...amounts] = await Promise.all([model.countDocuments(filter), ...Object.values(groups).map((one) => model.countDocuments({ $and: [base, one] } as object))]);
  const counts = Object.fromEntries(Object.keys(groups).map((key, index) => [key, amounts[index]]));
  const page = { skip, limit: query.limit };
  switch (query.kind) {
    case "users": {
      const [rows, reported] = await Promise.all([User.find(filter).select("name email image role isEmailVerified suspendedAt suspensionReason createdAt").sort({ createdAt: -1, _id: -1 }).setOptions(page).lean(), reportedItems()]);
      const [authors, owners] = await Promise.all([Job.distinct("author", { _id: { $in: reported.jobs }, ...openJobs(now) }), Company.distinct("userId", { _id: { $in: reported.companies } })]);
      return answer(rows.map((row) => ({ ...row, reported: has([...reported.users, ...authors, ...owners], row._id) })), total, counts);
    }
    case "companies": return answer(await Company.find(filter).select(`${COMPANY} website companyLocation careersSlug verification createdAt`).sort({ "verification.requestedAt": -1, createdAt: -1, _id: -1 }).setOptions(page).lean(), total, counts);
    case "jobs": {
      const [rows, reported] = await Promise.all([Job.find(filter).select("title status moderation author companyId location locationType isActive ownerUnavailable applicationDeadline sponsoredUntil createdAt publishedAt").populate("author", "name").populate("company", "companyName")
        .sort({ createdAt: -1, _id: -1 }).setOptions(page).lean(), reportedItems()]);
      return answer(rows.map((row) => ({ ...row, state: jobState(row as JobRow, has(reported.jobs, row._id), now) })), total, counts);
    }
    case "reviews": {
      const rows = await Review.find(filter).select("+authorId").populate("companyId", "companyName companyLogo userId").sort({ createdAt: query.status === "published" ? -1 : 1, _id: 1 }).setOptions(page).lean();
      const company = (row: (typeof rows)[number]) => row.companyId as unknown as { _id: Id; userId: Id; companyName?: string; companyLogo?: string } | null;
      const evidence = await authorEvidence(rows.map((row) => ({ companyId: company(row)?._id, authorId: row.authorId })));
      const members = await CompanyMember.find({ companyId: { $in: rows.flatMap((row) => company(row)?._id || []) }, status: "active" }).select("companyId userId").lean();
      const people = await User.find({ _id: { $in: [...members.flatMap((row) => row.userId || []), ...rows.flatMap((row) => company(row)?.userId || [])] } }).select("name").lean();
      const team = (row: (typeof rows)[number]) => [company(row)?.userId, ...members.filter((member) => String(member.companyId) === String(company(row)?._id)).map((member) => member.userId)].map((id) => people.find((person) => String(person._id) === String(id))?.name || "");
      // Staff judge the text and what JobHub knows about the author, not the person's name.
      return answer(rows.map((row, index) => { const { authorId: _author, companyId: _company, ...rest } = row, about = company(row);
        return { ...rest, companyId: about && { _id: about._id, companyName: about.companyName, companyLogo: about.companyLogo }, evidence: evidence[index], check: checkText([row.title, row.pros, row.cons, row.process, ...(row.questions || [])], team(row)) }; }), total, counts);
    }
    case "support": {
      const rows = await Contact.find(filter).select("fullName email department subject message status resolutionNote createdAt").sort({ createdAt: -1, _id: -1 }).setOptions(page).lean();
      const accounts = await User.find({ email: { $in: rows.map((row) => row.email) }, ...alive }).select("name email image role createdAt").lean();
      return answer(rows.map((row) => { const account = accounts.find((one) => one.email.toLowerCase() === row.email); return { ...row, status: row.status || "open", ...(account ? { account: { _id: account._id, name: account.name, image: account.image, role: account.role, createdAt: (account as { createdAt?: Date }).createdAt } } : {}) }; }), total, counts);
    }
    case "subscriptions": return answer(await BillingAccount.find(filter).select("companyId stripeStatus snapshot paidThrough cancelAtPeriodEnd scheduledPlan createdAt").populate("companyId", COMPANY).sort({ updatedAt: -1, _id: -1 }).setOptions(page).lean(), total, counts);
    case "invoices": return answer(await BillingInvoice.find(filter).select("companyId stripeInvoiceId amountPaidCents currency reversedAt paidAt planKey planVersion periodEnd").populate("companyId", COMPANY).sort({ paidAt: -1, _id: -1 }).setOptions(page).lean(), total, counts, await invoiceTotals(now));
    case "stripe-events": {
      const read = (match: Filter) => StripeEvent.find(match).select("type status attempts lastError companyId createdAt updatedAt processedAt").populate("companyId", "companyName").sort({ createdAt: -1, _id: -1 });
      const [rows, failed] = await Promise.all([read(filter).setOptions(page).lean(), read({ status: "failed" }).limit(5).lean()]);
      return answer(rows, total, counts, { failed });
    }
    case "audit": return answer(await auditRows(filter, skip, query.limit), total, counts);
  }
}

export async function adminOverview() {
  const now = new Date(), date = new Date(now.getTime() - 30 * DAY), live = { status: "published", startsAt: { $lte: now }, endsAt: { $gt: now } } as object;
  const [users, companies, verified, jobs, sponsored, applications, newUsers, newApplications, trend, money, reviews, oldest, asking, askingCount, reports, support, answering, failedStripeEvents, pastDue, decisions, event] = await Promise.all([
    User.countDocuments(alive), Company.countDocuments(), Company.countDocuments({ "verification.status": "verified" }), Job.countDocuments(openJobs(now)), Job.countDocuments({ ...openJobs(now), sponsoredUntil: { $gt: now } }), Application.countDocuments(),
    User.countDocuments({ createdAt: { $gte: date }, ...alive }), Application.countDocuments({ createdAt: { $gte: date } }),
    Application.aggregate<{ _id: string; value: number }>([{ $match: { createdAt: { $gte: date } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, value: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    invoiceTotals(now), Review.countDocuments({ status: "pending" }), Review.findOne({ status: "pending" }).sort({ createdAt: 1 }).select("createdAt").lean(),
    Company.find({ "verification.status": "pending" }).sort({ "verification.requestedAt": 1 }).limit(2).select("companyName").lean(), Company.countDocuments({ "verification.status": "pending" }), reportList("open", 0, 1),
    Contact.countDocuments({ status: { $in: [null, "open", "in_progress"] } }), Contact.countDocuments({ status: "in_progress" }), StripeEvent.countDocuments({ status: "failed" }), BillingAccount.countDocuments({ stripeStatus: { $in: ["past_due", "unpaid"] } }),
    auditRows({}, 0, 3), HiringEvent.findOne(live).sort({ startsAt: 1 }).select("title").lean()]);
  return { generatedAt: now.toISOString(), totals: { users, companies, verified, openJobs: jobs, sponsored, applications },
    attention: { pendingReviews: reviews, oldestReview: oldest?.createdAt, pendingVerification: askingCount, asking: asking.map((row) => row.companyName || "A company"),
      pendingReports: reports.counts.open + reports.counts.reviewing, newestReport: reports.rows[0] ? { targetKind: reports.rows[0].targetKind, createdAt: reports.rows[0].createdAt } : undefined, openSupport: support, answering, failedStripeEvents, pastDue },
    last30Days: { newUsers, newApplications, paidUsdCents: money.paidCents, paidInvoices: money.paid }, applicationsPerDay: trend.map((row) => ({ day: row._id, count: row.value })), decisions, liveEvent: event || null };
}
/** For the numbers in the side menu: what waits for a decision. */
export const adminMenuCounts = async () => {
  const [companies, reviews, reports, support] = await Promise.all([Company.countDocuments({ "verification.status": "pending" }), Review.countDocuments({ status: "pending" }),
    Report.aggregate<{ total: number }>([{ $match: { status: { $in: PENDING } } }, { $group: { _id: { kind: "$targetKind", id: "$targetId", status: "$status" } } }, { $count: "total" }]), Contact.countDocuments({ status: { $in: [null, "open", "in_progress"] } })]);
  return { companies, reviews, reports: reports[0]?.total || 0, support };
};

const reportsAbout = async (targets: Array<{ kind: string; ids: unknown[] }>) => Report.find({ status: { $in: PENDING }, $or: targets.map(({ kind, ids }) => ({ targetKind: kind, targetId: { $in: ids } })) } as object).select("targetKind targetId category createdAt").sort({ createdAt: -1 }).limit(500).lean();
const hostOf = (website?: string) => { try { return new URL(/^https?:/i.test(website || "") ? website! : `https://${website}`).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; } };
/** Whether the address and the website are of the same company, as far as their names tell. */
export const emailFitsWebsite = (email = "", website = "") => { const host = hostOf(website), mail = email.split("@")[1]?.toLowerCase() || ""; return host.includes(".") && mail.includes(".") && (host === mail || host.endsWith(`.${mail}`) || mail.endsWith(`.${host}`)); };

/** Everything needed to decide about one account, company or job. */
export async function adminDetails(kind: "users" | "companies" | "jobs", id: string) {
  const now = new Date(), key = new Types.ObjectId(id);
  if (kind === "jobs") {
    const job = await Job.findOne({ _id: key, ...alive }).select("title description status moderation author companyId location isActive ownerUnavailable applicationDeadline sponsoredUntil createdAt publishedAt").populate("author", "name image").populate("company", "companyName companyLogo verification.status").lean() as any;
    if (!job) throw new AppError("Job not found", 404);
    const reports = await reportsAbout([{ kind: "job", ids: [key] }]);
    return { _id: job._id, title: job.title, description: String(job.description || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim().slice(0, 600), moderation: job.moderation, state: jobState(job, !!reports.length, now), postedAt: job.publishedAt || job.createdAt, location: job.location,
      author: job.author && { _id: job.author._id, name: job.author.name, image: job.author.image }, company: job.company && { _id: job.company._id, name: job.company.companyName, logo: job.company.companyLogo, verified: job.company.verification?.status === "verified" },
      reports: reports.length, categories: [...new Set(reports.map((row) => row.category))] };
  }
  if (kind === "companies") {
    const company = await Company.findById(key).select(`${COMPANY} website companyLocation userId verification createdAt`).populate("userId", "name email isEmailVerified").lean() as any;
    if (!company) throw new AppError("Company not found", 404);
    const owned = jobOwnerFilter({ _id: key, userId: company.userId?._id }) as Filter, jobs = await Job.distinct("_id", { ...owned, ...alive } as object);
    const [open, reports, { entitlement }] = await Promise.all([Job.countDocuments({ ...owned, ...openJobs(now) }), reportsAbout([{ kind: "company", ids: [key] }, { kind: "job", ids: jobs }]), currentEntitlement(String(key))]);
    return { _id: key, name: company.companyName, logo: company.companyLogo, industries: company.industries, website: company.website, location: company.companyLocation, verification: company.verification, createdAt: company.createdAt, owner: company.userId && { _id: company.userId._id, name: company.userId.name, email: company.userId.email },
      emailFits: !!company.userId?.isEmailVerified && emailFitsWebsite(company.userId?.email, company.website), openJobs: open, reports: reports.length, plan: entitlement.name };
  }
  const user = await User.findOne({ _id: key, ...alive }).select("name email image role isEmailVerified suspendedAt suspensionReason createdAt").lean();
  if (!user) throw new AppError("Account not found", 404);
  const company = user.role === "recruiter" ? await Company.findOne({ userId: key }).select("companyName verification.status").lean() : null;
  const owned = (company ? jobOwnerFilter({ _id: company._id, userId: key }) : { author: key }) as Filter;
  const jobs = user.role === "recruiter" ? await Job.find({ ...owned, ...alive } as object).select("title status isActive ownerUnavailable moderation applicationDeadline sponsoredUntil createdAt publishedAt").sort({ createdAt: -1 }).limit(500).lean() : [];
  const ids = jobs.map((job) => job._id);
  const [reports, applicants, sent, plan, decisions] = await Promise.all([reportsAbout([{ kind: "user", ids: [key] }, { kind: "job", ids }, ...(company ? [{ kind: "company", ids: [company._id] }] : [])]), ids.length ? Application.countDocuments({ job_id: { $in: ids }, isWithdrawn: { $ne: true } }) : 0,
    user.role === "seeker" ? Application.countDocuments({ applicant: key, isWithdrawn: { $ne: true } }) : 0, company ? currentEntitlement(String(company._id)).then(({ entitlement }) => entitlement.name) : undefined, auditRows({ targetId: { $in: [id, ...(company ? [String(company._id)] : []), ...ids.map(String)] } }, 0, 12)]);
  const listed = jobs.map((job) => ({ _id: job._id, title: job.title, state: jobState(job as JobRow, has(reports.map((row) => row.targetId), job._id), now), createdAt: job.publishedAt || job.createdAt }));
  const about = reports[0] && (await namesOf([reports[0]])).get(`${reports[0].targetKind}:${reports[0].targetId}`);
  return { ...user, company: company && { _id: company._id, name: company.companyName, verification: company.verification?.status || "unverified" }, plan, jobs: listed.slice(0, 20), jobCount: listed.length, openJobs: listed.filter(({ state }) => ["online", "reported", "promoted"].includes(state)).length, applicants, applications: sent,
    reports: { count: reports.length, newest: reports[0]?.createdAt, targetKind: reports[0]?.targetKind, about }, decisions, lastJobAt: listed[0]?.createdAt };
}

const MOST = 10_000;
/** The whole list for a spreadsheet, newest first. */
export async function adminExport(kind: "invoices" | "audit", status?: string, search?: string) {
  const time = (value?: Date | null) => value ? value.toISOString().slice(0, 16).replace("T", " ") : "";
  if (kind === "invoices") {
    const rows = await BillingInvoice.find().populate("companyId", "companyName").sort({ paidAt: -1 }).limit(MOST).lean();
    return toCsv(["Company", "Paid (UTC)", "Amount", "Currency", "State", "Given back (UTC)", "Plan", "Version", "Paid until (UTC)", "Stripe invoice"], rows.map((row) => [(row.companyId as unknown as { companyName?: string } | null)?.companyName || "", time(row.paidAt), (row.amountPaidCents / 100).toFixed(2), row.currency.toUpperCase(), row.reversedAt ? "Given back" : "Paid", time(row.reversedAt), row.planKey, row.planVersion, time(row.periodEnd), row.stripeInvoiceId]));
  }
  const groups = groupsOf(new Date()).audit;
  if (status && !Object.hasOwn(groups, status)) throw new AppError("Invalid status filter", 400);
  const rows = await auditRows({ $and: [groups[status || "all"], search ? await auditSearch(new RegExp(escapeRegex(search, 80), "i")) : {}] }, 0, MOST);
  return toCsv(["When (UTC)", "Administrator", "Decision", "About", "Kind", "Before", "After", "Reason", "ID"], rows.map((row) => [time(row.createdAt), row.actor, row.action, row.about || "", row.targetKind, row.before, row.after, row.reason, row.targetId]));
}
