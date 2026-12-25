import BillingPlan, { PlanLimits } from "./billing.plan.model";
import { AppError } from "../../lib/errors";
import { assertId } from "../../lib/query";
import { assertPlanWrite } from "./billing.service";
import mongoose from "mongoose";
import BillingAccount from "./billing.account.model";
import Company from "../Company/company.model";
import { recordAudit } from "../Operations/operations.services";

type PlanData = { key: string; name: string; description: string; priceCents: number|null;
  limits: PlanLimits; features: string[]; enterprise: boolean };
const selection = "key version name description priceCents currency limits features published isCurrent enterprise createdAt updatedAt";
/** With the number of companies that have each version now. Everyone without a paid plan is on the free one. */
export const allPlans = async () => {
  const [plans, used, companies] = await Promise.all([BillingPlan.find().select(selection).sort({ key: 1, version: -1 }).limit(300).lean(),
    BillingAccount.aggregate<{ _id: { key: string; version: number }; count: number }>([{ $match: { stripeStatus: { $in: ["active", "past_due"] }, paidThrough: { $gt: new Date() }, snapshot: { $exists: true } } },
      { $group: { _id: { key: "$snapshot.key", version: "$snapshot.version" }, count: { $sum: 1 } } }]), Company.countDocuments()]);
  const paying = used.reduce((sum, row) => sum + row.count, 0);
  return plans.map((plan) => ({ ...plan, companies: plan.key === "free" ? (plan.isCurrent ? Math.max(0, companies - paying) : 0) : used.find((row) => row._id.key === plan.key && row._id.version === plan.version)?.count || 0 }));
};
const noted = async <T extends { _id: unknown; name: string; version: number } | null | undefined>(plan: T, actorId: string, action: string, before = "") => {
  if (plan) await recordAudit({ actorId, action, targetKind: "plan", targetId: String(plan._id), before, after: `${plan.name}, version ${plan.version}` });
  return plan;
};
export const createPlan = async (body: PlanData, actorId: string) => {
  assertPlanWrite(body);
  if (await BillingPlan.exists({ key: body.key })) throw new AppError("Plan key already exists", 409);
  return noted(await BillingPlan.create({ ...body, version: 1, published: false, isCurrent: false, currency: "usd", createdBy: actorId }), actorId, "plan.create");
};
export const managePlan = async (id: string, body: { action: "edit"|"publish"|"hide"|"duplicate"; changes?: Partial<PlanData>; newKey?: string; newName?: string }, actorId: string) => {
  const plan = await BillingPlan.findById(assertId(id, "plan ID"));
  if (!plan) throw new AppError("Plan not found", 404);
  if (body.action === "duplicate") {
    if (!body.newKey || !body.newName || await BillingPlan.exists({ key: body.newKey })) throw new AppError("Choose a unique new plan key", 409);
    const clone = plan.toObject();
    return noted(await BillingPlan.create({ key: body.newKey, name: body.newName, version: 1,
      description: clone.description, priceCents: clone.priceCents, limits: clone.limits,
      features: clone.features, enterprise: clone.enterprise, published: false, isCurrent: false, createdBy: actorId }), actorId, "plan.copy", `${plan.name}, version ${plan.version}`);
  }
  if (body.action === "hide") {
    if (!plan.isCurrent || !plan.published || plan.key === "free") throw new AppError("Only a visible paid plan can be hidden", 409);
    return noted(await BillingPlan.findByIdAndUpdate(plan._id, { $set: { published: false } }, { returnDocument: "after" }), actorId, "plan.hide");
  }
  if (body.action === "edit") {
    if (!body.changes) throw new AppError("Plan edits are required", 400);
    const latest = await BillingPlan.findOne({ key: plan.key }).sort({ version: -1 });
    if (!latest || latest._id.toString() !== plan._id.toString())
      throw new AppError("Edit the latest version rather than an archived version", 409);
    const proposed = { key: plan.key, name: body.changes.name ?? plan.name, description: body.changes.description ?? plan.description,
      priceCents: body.changes.priceCents === undefined ? plan.priceCents : body.changes.priceCents,
      limits: { ...JSON.parse(JSON.stringify(plan.limits)), ...body.changes.limits }, features: body.changes.features ?? plan.features,
      enterprise: body.changes.enterprise ?? plan.enterprise };
    assertPlanWrite(proposed);
    if (!plan.published && !plan.isCurrent) {
      return noted(await BillingPlan.findByIdAndUpdate(plan._id, { $set: { ...proposed } }, { returnDocument: "after", runValidators: true }), actorId, "plan.edit");
    }
    // Published versions are immutable; existing subscription snapshots remain unchanged.
    return noted(await BillingPlan.create({ ...proposed, version: plan.version + 1, isCurrent: false,
      published: false, currency: "usd", createdBy: actorId }), actorId, "plan.edit", `version ${plan.version}`);
  }
  if (body.action === "publish") {
    if (plan.enterprise === false && plan.priceCents === null) throw new AppError("Set a plan price before publication", 400);
    const session = await mongoose.startSession();
    try {
      let published;
      await session.withTransaction(async () => {
        const latest = await BillingPlan.findOne({ key: plan.key }).sort({ version: -1 }).session(session);
        if (latest?._id.toString() !== plan._id.toString()) throw new AppError("Only the latest version can be published", 409);
        // Demote an old current version before promoting the new version (unique partial index).
        await BillingPlan.updateMany({ key: plan.key, isCurrent: true, _id: { $ne: plan._id } },
          { $set: { isCurrent: false, published: false } }, { session });
        published = await BillingPlan.findByIdAndUpdate(plan._id,
          { $set: { published: true, isCurrent: true } }, { returnDocument: "after", session });
      }, { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } });
      return await noted(published as typeof plan | undefined, actorId, "plan.publish");
    } finally { await session.endSession(); }
  }
  throw new AppError("Invalid plan action", 400);
};
