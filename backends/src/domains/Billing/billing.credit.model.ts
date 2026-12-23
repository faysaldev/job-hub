import { Schema, model } from "mongoose";
const schema = new Schema({
  companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true },
  stripeInvoiceId: { type: String, required: true, unique: true },
  total: { type: Number, required: true, min: 0 }, remaining: { type: Number, required: true, min: 0 },
  expiresAt: { type: Date, required: true },
  /** Balance and expiry before a payment reversal, to restore them if a dispute is won. */
  beforeReversal: { remaining: Number, expiresAt: Date },
}, { timestamps: true });
schema.index({ companyId: 1, expiresAt: 1, remaining: 1 });
export default model("BillingCreditGrant", schema);
