import { z } from "zod";
import { jobTemplateFields } from "../Jobs/job.validation";
import { PLACEHOLDERS, unknownPlaceholders } from "./template.render";

/** Text sent to candidates, with placeholders filled in per person. */
export const messageText = z.string().trim().min(1, "Write a message").max(3000).superRefine((text, context) => {
  const unknown = unknownPlaceholders(text);
  if (unknown.length) context.addIssue({ code: "custom",
    message: `Unknown placeholder {{${unknown[0]}}}. Use ${PLACEHOLDERS.map((name) => `{{${name}}}`).join(", ")}` });
});
const name = z.string().trim().min(1, "Name the template").max(80);
export const saveTemplate = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("message"), name, body: messageText }),
  z.object({ kind: z.literal("job"), name, job: jobTemplateFields }),
]);
export const listTemplates = z.object({ kind: z.enum(["message", "job"]).optional() });
