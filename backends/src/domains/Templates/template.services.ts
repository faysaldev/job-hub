import type { z } from "zod";
import { AppError } from "../../lib/errors";
import { assertId } from "../../lib/query";
import { companyForActor } from "../Company/company.access";
import { DEFAULT_TEMPLATES } from "./template.defaults";
import Template, { TemplateKind } from "./template.model";
import type { saveTemplate } from "./template.validation";

type TemplateInput = z.infer<typeof saveTemplate>;
const MAX_TEMPLATES = 100;
const duplicate = (error: unknown) => {
  if ((error as { code?: number })?.code === 11000) throw new AppError("A template with this name already exists", 409);
  throw error;
};

const list = async (actorId: string, kind?: TemplateKind) => {
  const { company } = await companyForActor(actorId, "applications");
  const own = await Template.find({ companyId: company._id, ...(kind ? { kind } : {}) }).select("-companyId").sort({ name: 1 }).lean();
  return [...own.map((row) => ({ ...row, builtIn: false })), ...DEFAULT_TEMPLATES.filter((row) => !kind || row.kind === kind)];
};
const create = async (actorId: string, input: TemplateInput) => {
  const { company } = await companyForActor(actorId, "applications");
  if (await Template.countDocuments({ companyId: company._id }) >= MAX_TEMPLATES)
    throw new AppError(`A company can keep ${MAX_TEMPLATES} templates. Delete one first.`, 409);
  return Template.create({ ...input, companyId: company._id, createdBy: actorId }).catch(duplicate);
};
const update = async (actorId: string, id: string, { kind, ...changes }: TemplateInput) => {
  const { company } = await companyForActor(actorId, "applications");
  const saved = await Template.findOneAndUpdate({ _id: assertId(id, "template ID"), companyId: company._id, kind }, { $set: changes },
    { returnDocument: "after", runValidators: true }).catch(duplicate);
  if (!saved) throw new AppError("Template not found", 404);
  return saved;
};
const remove = async (actorId: string, id: string) => {
  const { company } = await companyForActor(actorId, "applications");
  const deleted = await Template.findOneAndDelete({ _id: assertId(id, "template ID"), companyId: company._id });
  if (!deleted) throw new AppError("Template not found", 404);
  return { deleted: true };
};
export default { list, create, update, remove };
