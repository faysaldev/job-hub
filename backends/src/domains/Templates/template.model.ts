import { Schema, Types, model } from "mongoose";

export type TemplateKind = "message" | "job";
export interface ITemplate {
  _id: Types.ObjectId;
  companyId: Types.ObjectId;
  kind: TemplateKind;
  name: string;
  /** Message text; may contain the placeholders in template.render.ts. */
  body?: string;
  /** Job form fields, checked by the same rules as a job. */
  job?: Record<string, unknown>;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
const templateSchema = new Schema<ITemplate>({
  companyId: { type: Schema.Types.ObjectId, ref: "Company", required: true, immutable: true },
  kind: { type: String, enum: ["message", "job"], required: true, immutable: true },
  name: { type: String, trim: true, required: true, maxlength: 80 },
  body: { type: String, maxlength: 3000 },
  job: { type: Schema.Types.Mixed },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true, versionKey: false });
templateSchema.index({ companyId: 1, kind: 1, name: 1 }, { unique: true });
export default model<ITemplate>("HiringTemplate", templateSchema);
