"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/src/components/ui/dialog";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Textarea } from "@/src/components/ui/textarea";
import { Field } from "@/src/components/ui/field";
import { Notice } from "@/src/components/ui/notice";
import { Check, FileText, Send } from "lucide-react";
import { useApplyToJobMutation } from "@/src/redux/features/applications/applicationsApi";
import { useGetBoostOfferQuery } from "@/src/redux/features/stripe/stripeApi";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import {
  useGetSeekerProfileQuery,
} from "@/src/redux/features/seeker/seekerApi";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { cn } from "@/src/lib/utils";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { useGetJobByIdQuery } from "@/src/redux/features/jobs/jobsApi";
import { forgetReferral, referralFor } from "@/src/lib/referral";
import ScreeningAnswers from "./ScreeningAnswers";
import { signInPath } from "@/src/lib/signIn";
import { useAuth } from "@/src/hooks/useAuth";
import { useGetAppliedJobIdsQuery, useGetSavedJobIdsQuery } from "@/src/redux/features/generals/generalsApi";

interface ApplyJobModalProps {
  jobId: string;
  jobTitle: string;
  companyName: string;
}

export default function ApplyJobModal({
  jobId,
  jobTitle,
  companyName,
}: ApplyJobModalProps) {
  const [open, setOpen] = useState(false);
  const { isAuthenticated, sessionChecked } = useAuth();
  // Fetch real persisted state. The old Redux ID arrays were never populated.
  const { data: appliedJobIds = [], isFetching: checkingApplications } = useGetAppliedJobIdsQuery(undefined, { skip: !isAuthenticated });
  // The page is readable before it is known who is reading.
  const checking = !sessionChecked || (isAuthenticated && checkingApplications);
  const { data: savedJobIds = [] } = useGetSavedJobIdsQuery(undefined, { skip: !isAuthenticated });
  const isApplied = appliedJobIds.includes(jobId);
  const isSaved = savedJobIds.includes(jobId);
  const [coverLetter, setCoverLetter] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [boostSelected, setBoostSelected] = useState(false);
  const { data: boostPrice, isFetching: boostPriceLoading, isError: boostPriceError } = useGetBoostOfferQuery(undefined, { skip: !open });
  const boostOffer = boostPrice?.data;
  const canBoost = !!boostOffer?.available && !boostPriceError;
  const formattedBoostPrice = canBoost && typeof boostOffer?.priceCents === "number" ?
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(boostOffer.priceCents / 100) : null;

  const { data: jobResponse, isLoading: questionsLoading, isError: questionsError, refetch: reloadQuestions } = useGetJobByIdQuery(jobId, { skip: !open });
  const questions = jobResponse?.data.screeningQuestions || [];
  // Read when the form opens: storage does not exist while the page is made on the server.
  const [referral, setReferral] = useState<string>();
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // API Queries and Mutations
  const { data: profileResponse } = useGetSeekerProfileQuery(undefined, { skip: !isAuthenticated });
  const [applyToJob, { isLoading }] = useApplyToJobMutation();
  const [uploadFile, { isLoading: isUploadingResume }] = useUploadFileMutation();
  const [uploadedResumeName, setUploadedResumeName] = useState("");
  const handleResumeFile = async (file?: File) => {
    if (!file) return;
    try {
      const uploaded = await uploadFile({ file, kind: "resume" }).unwrap();
      setResumeUrl(uploaded.data.url);
      setUploadedResumeName(uploaded.data.fileName);
      toast.success("Resume uploaded privately");
    } catch (error: any) {
      toast.error(error?.data?.message || error?.error || "Unable to upload resume");
    }
  };

  const router = useRouter();
  const profile = (profileResponse as any)?.data;
  // A profile saved without a resume still has a resume record, with an empty link.
  const currentResumeUrl: string = profile?.resume?.resumeLink || "";
  const currentResumeName = profile?.resume?.resumeName || "Resume";

  // Initialize resume URL from profile
  useEffect(() => {
    if (currentResumeUrl && !resumeUrl) {
      setResumeUrl(currentResumeUrl);
    }
  }, [currentResumeUrl, resumeUrl]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isLoading || isApplied || checkingApplications) return;
    if (!resumeUrl) {
      toast.error("Upload a resume or select one from your profile");
      return;
    }

    if (coverLetter.length < 150) {
      toast.error("Cover letter must be at least 150 characters");
      return;
    }

    if (coverLetter.length > 1300) {
      toast.error("Cover letter must not exceed 1300 characters");
      return;
    }

    if (boostSelected && !canBoost) {
      toast.error("The highlight is not available. Untick it to send your application.");
      return;
    }
    try {
      const res = (await applyToJob({
        job_id: jobId,
        cover_letter: coverLetter,
        resume_url: resumeUrl,
        boost: boostSelected,
        ...(referral ? { referral_code: referral } : {}),
        screening_answers: questions.flatMap((row) => row._id && answers[row._id]?.trim() ? [{ question_id: row._id, answer: answers[row._id].trim() }] : []),
      }).unwrap()) as any;
      forgetReferral(jobId);
      if (res?.data?.checkoutData?.checkoutUrl) {
        window.location.assign(res.data.checkoutData.checkoutUrl);
      } else if (res?.data?.checkoutData?.status === "verifying" && res?.data?.checkoutData?.sessionId) {
        router.push(`/applied-successfully?session_id=${encodeURIComponent(res.data.checkoutData.sessionId)}`);
      } else {
        if (res?.data?.paymentUnavailable) {
          toast.warning(res?.data?.paymentMessage || "Application submitted as Standard. Optional payment is unavailable.");
        } else toast.success("Application sent");
        setOpen(false);
        router.push("/applied-successfully");
        setCoverLetter("");
        setAnswers({});
        setResumeUrl("");
        setBoostSelected(false);
      }
    } catch (error: any) {
      const fields = apiFieldErrors(error);
      toast.error(Object.values(fields)[0] || apiErrorMessage(error, "Failed to submit application"));
      // The employer may have changed the questions while this form was open.
      if (Object.keys(fields).some((name) => name.startsWith("screening_answers"))) void reloadQuestions();
    }
  };

  const handleApplyClick = () => {
    if (!isAuthenticated) {
      toast.info("Sign in to apply. You will come back to this job.");
      router.push(signInPath(`/job/${jobId}`));
      return;
    }
    setReferral(referralFor(jobId));
    setOpen(true);
  };

  const written = coverLetter.length, letterReady = written >= 150 && written <= 1300;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button size="lg" className="w-full" onClick={handleApplyClick} disabled={isApplied || checking} aria-label={isApplied ? "Already applied to this job" : "Apply for this job"}>
        {isApplied ? <Check /> : <Send />}{isApplied ? "Applied" : checking ? "One moment…" : "Apply now"}</Button>
      <DialogContent className="sm:max-w-2xl sm:p-8">
        <form onSubmit={handleApply} className="min-w-0 space-y-6">
          <DialogHeader className="pr-8 text-left"><DialogTitle className="text-2xl font-semibold tracking-tight wrap-break-word text-ink">Apply for {jobTitle}</DialogTitle><DialogDescription>{companyName}{isSaved && " · on your saved jobs"}</DialogDescription></DialogHeader>
          <div className="space-y-1.5"><p className="text-sm font-medium text-ink">Resume</p>
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-canvas p-3.5"><FileText aria-hidden="true" className="size-5 shrink-0 text-brand" />
              <div className="min-w-0 flex-1 basis-40"><p className="truncate text-sm font-medium text-ink">{resumeUrl ? uploadedResumeName || currentResumeName : "No resume yet"}</p><p className="text-xs text-ink-soft">{!resumeUrl ? "PDF or DOCX, up to 10 MB" : uploadedResumeName ? "New file, ready to send" : "From your profile"}</p></div>
              <label className={buttonVariants({ variant: "outline", size: "sm", className: "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand" })}>{isUploadingResume ? "Uploading…" : resumeUrl ? "Use another file" : "Choose file"}
                <input type="file" className="sr-only" disabled={isUploadingResume} accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => { void handleResumeFile(event.target.files?.[0]); event.target.value = ""; }} /></label></div></div>
          {questionsError && <Notice tone="error">The employer&rsquo;s questions could not be loaded.{" "}<button type="button" className="font-semibold underline" onClick={() => void reloadQuestions()}>Try again</button></Notice>}
          <ScreeningAnswers questions={questions} answers={answers} onChange={(id, answer) => setAnswers((current) => ({ ...current, [id]: answer }))} />
          <Field id="coverLetter" label="Cover letter" hint={<span aria-live="polite">{written < 150 ? `Write ${150 - written} more characters.` : `${written} of 1300 characters`}</span>}>
            <Textarea id="coverLetter" rows={7} placeholder="Why this job, and what you would bring to it." value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} maxLength={1300} required /></Field>
          {referral && <Notice>You came through a referral link. The employer will see who referred you.{" "}<button type="button" className="font-semibold underline" onClick={() => { forgetReferral(jobId); setReferral(undefined); }}>Apply without it</button></Notice>}
          {/* Optional, server-priced checkout; no bids or ranking guarantees. */}
          <label className={cn("flex items-start gap-3 rounded-xl border border-line p-4", canBoost ? "cursor-pointer hover:border-line-strong" : "opacity-75")}>
            <input type="checkbox" checked={boostSelected} disabled={!canBoost || boostPriceLoading} onChange={(event) => setBoostSelected(event.target.checked)} className="mt-1" />
            <span className="text-sm"><span className="block font-medium text-ink">Highlight my application{formattedBoostPrice && <span aria-live="polite">, {formattedBoostPrice} once</span>}</span>
              <span className="mt-1 block leading-6 text-ink-soft">{boostPriceLoading ? "Checking the price…" : canBoost ? "Optional. You pay on the next page. It marks your application in the employer's list and does not promise an interview or an offer." : "Not available right now. Applying is free."}</span></span></label>
          <DialogFooter><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={isLoading} disabled={questionsLoading || questionsError || !letterReady || !resumeUrl || (boostSelected && !canBoost)}>{boostSelected ? "Send and continue to payment" : "Send application"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
