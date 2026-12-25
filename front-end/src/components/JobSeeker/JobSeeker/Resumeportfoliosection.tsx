"use client";

import { memo, useState } from "react";
import { useFormContext, useFormState } from "react-hook-form";
import { DetailCard } from "@/src/components/public/DetailHeader";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { ExternalLink, FileText, Upload } from "lucide-react";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import { assetErrorMessage, validateAssetFile } from "@/src/lib/assetUpload";
import { useOpenAsset } from "@/src/components/assets/SecureAssetLink";
import { apiErrorMessage } from "@/src/lib/apiErrors";
import { mergeResume } from "@/src/lib/resumeAutofill";
import { useParseResumeMutation } from "@/src/redux/features/matching/matchingApi";
import { toast } from "sonner";
import { ProfileFormValues } from "@/src/types";
import { webAddress } from "@/src/lib/profileRules";
import { errorProps } from "@/src/components/feedback/FieldError";

interface ResumePortfolioSectionProps {
  editing: boolean;
  profileData: any;
}

const ResumePortfolioSection = memo(
  ({ editing, profileData }: ResumePortfolioSectionProps) => {
    const { register, setValue, getValues, watch, control } = useFormContext<ProfileFormValues>();
    const { errors } = useFormState({ control });
    const [uploadFile, { isLoading: isUploading }] = useUploadFileMutation();
    const { openAsset } = useOpenAsset();
    const selectedResume = watch("resume");
    const [uploadedName, setUploadedName] = useState("");
    const uploadResume = async (file?: File) => {
      if (!file) return;
      const issue = validateAssetFile(file, "resume");
      if (issue) { toast.error(issue); return; }
      try {
        const result = await uploadFile({ file, kind: "resume" }).unwrap();
        setValue("resume", result.data.url, { shouldDirty: true, shouldValidate: true });
        setUploadedName(result.data.fileName || file.name);
        toast.success("Resume stored securely. Save your profile to attach it.");
      } catch (error: any) { toast.error(assetErrorMessage(error, "Resume upload failed")); }
    };

    const [parseResume, { isLoading: isReading }] = useParseResumeMutation();
    const [filled, setFilled] = useState<string[] | null>(null);
    const fillFromResume = async () => {
      try {
        const found = await parseResume(selectedResume).unwrap();
        const result = mergeResume(getValues(), found, () => crypto.randomUUID());
        for (const [key, value] of Object.entries(result.changes))
          setValue(key as keyof ProfileFormValues, value, { shouldDirty: true });
        setFilled(result.filled);
      } catch (error) { toast.error(apiErrorMessage(error, "Your resume could not be read")); }
    };

    const saved = profileData?.resume?.resumeLink, site = webAddress(profileData?.portfolio);
    if (!editing) return (
      <DetailCard title="Resume and website"><div className="flex flex-wrap gap-2.5">
        {saved ? <Button type="button" variant="outline" onClick={() => void openAsset(saved)}><FileText />View resume</Button> : <p className="w-full text-sm text-ink-soft">No resume added yet.</p>}
        {site && <Button asChild variant="outline"><a href={site} target="_blank" rel="noopener noreferrer"><ExternalLink />Website</a></Button>}</div></DetailCard>);
    return (
      <DetailCard title="Resume and website"><div className="space-y-5">
        <div><label className={buttonVariants({ variant: "outline", className: "w-full cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand" })}>
          <Upload aria-hidden="true" />{isUploading ? "Uploading…" : "Choose resume file"}
          <input type="file" className="sr-only" disabled={isUploading} accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(event) => { void uploadResume(event.target.files?.[0]); event.target.value = ""; }} /></label>
          <p className="mt-2 text-xs text-ink-soft">{selectedResume?.startsWith("asset:") ? `Your private file is attached${uploadedName ? `: ${uploadedName}` : ""}.` : "PDF or DOCX, up to 10 MB."}</p></div>
        {selectedResume?.startsWith("asset:") && <div className="rounded-xl bg-canvas p-4"><Button type="button" variant="outline" size="sm" loading={isReading} disabled={isUploading} onClick={() => void fillFromResume()}>Fill my profile from this resume</Button>
          <p role="status" className="mt-2 text-xs leading-5 text-ink-soft">{!filled ? "Fills empty fields only. Nothing is saved until you save your profile." :
            filled.length ? `Added: ${filled.join(", ")}. Check each part before you save; dates and job titles are the most likely to be wrong.` : "Nothing new was found in this resume."}</p></div>}
        {/* The reference of an uploaded file means nothing to people, so the field is only for links. */}
        {!selectedResume?.startsWith("asset:") && <Field id="resume" label="Or a link to your resume" error={errors.resume?.message}><Input id="resume" {...register("resume")} {...errorProps("resume", errors.resume?.message)} placeholder="https://" /></Field>}
        <Field id="website" label="Website or portfolio" error={errors.website?.message}><Input id="website" {...register("website")} {...errorProps("website", errors.website?.message)} placeholder="https://" /></Field>
      </div></DetailCard>);
  },
);

ResumePortfolioSection.displayName = "ResumePortfolioSection";
export default ResumePortfolioSection;
