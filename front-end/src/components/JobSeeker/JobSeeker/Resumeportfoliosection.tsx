"use client";
import { memo, useState } from "react";
import { useFormContext, useFormState } from "react-hook-form";
import { FileText, FileUp } from "lucide-react";
import { toast } from "sonner";
import { errorProps } from "@/src/components/feedback/FieldError";
import { Panel } from "@/src/components/public/blocks";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { assetErrorMessage, validateAssetFile } from "@/src/lib/assetUpload";
import { mergeResume } from "@/src/lib/resumeAutofill";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import { useParseResumeMutation } from "@/src/redux/features/matching/matchingApi";
import type { ProfileFormValues } from "@/src/types";

const isFile = (reference?: string) => !!reference?.startsWith("asset:");

/** Uploads a resume and fills in what the form still misses. The person checks it and saves. */
export const FillFromResume = memo(({ onName }: { onName: (name: string) => void }) => {
  const { setValue, getValues, watch } = useFormContext<ProfileFormValues>(), resume = watch("resume");
  const [uploadFile, { isLoading: uploading }] = useUploadFileMutation(), [parseResume, { isLoading: reading }] = useParseResumeMutation();
  const [result, setResult] = useState("");
  const read = async (reference: string) => {
    try {
      const { changes, filled } = mergeResume(getValues(), await parseResume(reference).unwrap(), () => crypto.randomUUID());
      for (const [key, value] of Object.entries(changes)) setValue(key as keyof ProfileFormValues, value, { shouldDirty: true });
      setResult(filled.length ? `Filled in: ${filled.join(", ")}. Check each part before you save. Dates and job titles are the most likely to be wrong.` : "The file is attached. It has nothing that your profile does not have yet.");
    } catch (error: unknown) { setResult(""); toast.error(apiErrorMessage(error, "Your resume is attached, but it could not be read. Please fill in the form yourself.")); }
  };
  const upload = async (file?: File) => {
    if (!file) return;
    const issue = validateAssetFile(file, "resume");
    if (issue) { toast.error(issue); return; }
    try {
      const { data } = await uploadFile({ file, kind: "resume" }).unwrap();
      setValue("resume", data.url, { shouldDirty: true, shouldValidate: true }); onName(data.fileName || file.name);
      await read(data.url);
    } catch (error: unknown) { toast.error(assetErrorMessage(error, "The file was not uploaded. Please try again.")); }
  };
  const busy = uploading || reading;
  return <Panel className="border-brand-200 bg-brand-50 shadow-none"><div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3"><div className="flex min-w-0 flex-[1_1_300px] items-center gap-3.5"><FileUp aria-hidden="true" strokeWidth={1.8} className="size-7 shrink-0 text-brand" />
    <div className="space-y-0.5"><h2 className="text-base font-bold text-ink">Fill this in from your resume</h2><p role="status" className="text-note text-ink-soft">{busy ? uploading ? "Uploading your file…" : "Reading your resume…" : result || "We read a PDF or Word file. You check everything before it is saved."}</p></div></div>
    <div className="flex flex-wrap gap-2.5">{isFile(resume) && !result && <Button type="button" variant="outline" disabled={busy} onClick={() => void read(resume)}>Use my saved resume</Button>}
      <label className={buttonVariants({ variant: "outline", className: "cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand has-disabled:pointer-events-none has-disabled:opacity-60" })}>{isFile(resume) ? "Upload a new one" : "Upload resume"}
        <input type="file" className="sr-only" disabled={busy} accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ""; }} /></label></div></div></Panel>;
});
FillFromResume.displayName = "FillFromResume";

export const ResumeSection = memo(({ name }: { name: string }) => {
  const { register, watch, setValue, control } = useFormContext<ProfileFormValues>(), { errors } = useFormState({ control }), resume = watch("resume");
  return <Panel title="Resume" note="Private until you apply.">{isFile(resume) ? <><p className="flex items-center gap-3 text-sm font-bold text-ink"><FileText aria-hidden="true" strokeWidth={1.8} className="size-5.5 shrink-0 text-brand" /><span className="min-w-0 truncate">{name || "Your resume"}</span></p>
      <Button type="button" variant="outline" className="w-full" onClick={() => setValue("resume", "", { shouldDirty: true })}>Remove it</Button></>
    // The reference of an uploaded file means nothing to people, so the field is only for links.
    : <Field id="resume" label="Or a link to your resume" error={errors.resume?.message}><Input id="resume" placeholder="https://" {...register("resume")} {...errorProps("resume", errors.resume?.message)} /></Field>}</Panel>;
});
ResumeSection.displayName = "ResumeSection";
