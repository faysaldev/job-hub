"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Check, Eye, FileText, FileX, Send } from "lucide-react";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import StageLine from "@/src/components/common/StageLine";
import NoticePage, { IconRing } from "@/src/components/feedback/NoticePage";
import { Rows, Who } from "@/src/components/public/blocks";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogPortal, DialogTitle } from "@/src/components/ui/dialog";
import { Field } from "@/src/components/ui/field";
import { Notice } from "@/src/components/ui/notice";
import { Textarea } from "@/src/components/ui/textarea";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { forgetReferral, referralFor } from "@/src/lib/referral";
import { signInPath } from "@/src/lib/signIn";
import { cn } from "@/src/lib/utils";
import { useApplyToJobMutation } from "@/src/redux/features/applications/applicationsApi";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import { useGetAppliedJobIdsQuery } from "@/src/redux/features/generals/generalsApi";
import { useGetJobByIdQuery } from "@/src/redux/features/jobs/jobsApi";
import { useGetSeekerProfileQuery } from "@/src/redux/features/seeker/seekerApi";
import { useGetBoostOfferQuery } from "@/src/redux/features/stripe/stripeApi";
import ScreeningAnswers from "./ScreeningAnswers";

interface ApplyJobModalProps {
  jobId: string;
  jobTitle: string;
  companyName: string;
  companyLogo?: string;
  /** "$62k to $84k a year" */
  pay?: string;
  /** The date to apply by has passed. */
  closed?: boolean;
  /** On phones the button becomes a bar at the bottom of the screen, with this beside it. */
  bar?: React.ReactNode;
}

type Step = "letter" | "questions" | "check";

export default function ApplyJobModal({
  jobId,
  jobTitle,
  companyName,
  companyLogo,
  pay,
  closed = false,
  bar,
}: ApplyJobModalProps) {
  const [open, setOpen] = useState(false), [step, setStep] = useState<Step>("letter"), [problem, setProblem] = useState(""), [stopped, setStopped] = useState<"" | "no" | "unknown">("");
  const heading = useRef<HTMLHeadingElement>(null);
  const { isAuthenticated, sessionChecked } = useAuth();
  // Fetch real persisted state. The old Redux ID arrays were never populated.
  const { data: appliedJobIds = [], isFetching: checkingApplications, refetch: reloadApplied } = useGetAppliedJobIdsQuery(undefined, { skip: !isAuthenticated });
  // The page is readable before it is known who is reading.
  const checking = !sessionChecked || (isAuthenticated && checkingApplications);
  const isApplied = appliedJobIds.includes(jobId);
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
      setProblem("");
      toast.success("Resume uploaded privately");
    } catch (error: any) {
      toast.error(error?.data?.message || error?.error || "Unable to upload resume");
    }
  };

  const router = useRouter();
  const profile = (profileResponse as any)?.data;
  // A profile saved without a resume still has a resume record, with an empty link.
  const currentResumeUrl: string = profile?.resume?.resumeLink || "";
  const resumeName = uploadedResumeName || profile?.resume?.resumeName || "Resume";

  // Initialize resume URL from profile
  useEffect(() => {
    if (currentResumeUrl && !resumeUrl) {
      setResumeUrl(currentResumeUrl);
    }
  }, [currentResumeUrl, resumeUrl]);

  const handleApply = async () => {
    if (isLoading || isApplied || checkingApplications) return;
    setProblem("");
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
        }
        setOpen(false);
        setStep("letter");
        router.push(`/applied-successfully?job=${jobId}`);
        setCoverLetter("");
        setAnswers({});
        setResumeUrl("");
        setBoostSelected(false);
      }
    } catch (error: any) {
      // No answer, or a fault on our side: nothing was wrong with what was written. Look whether it arrived before saying so.
      if (typeof error?.status !== "number" || error.status >= 500) {
        const { data: arrived } = await reloadApplied();
        if (arrived?.includes(jobId)) { setOpen(false); router.push(`/applied-successfully?job=${jobId}`); } else setStopped(arrived ? "no" : "unknown");
        return;
      }
      const fields = apiFieldErrors(error);
      setProblem(Object.values(fields)[0] || apiErrorMessage(error, "Your application could not be sent. Please try again."));
      // The employer may have changed the questions while this form was open.
      if (Object.keys(fields).some((name) => name.startsWith("screening_answers"))) { setStep("questions"); void reloadQuestions(); }
      else if (fields.cover_letter || fields.resume_url) setStep("letter");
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

  const written = coverLetter.length, letterReady = coverLetter.trim().length >= 30 && written <= 2000;
  const steps = ["letter", ...(questions.length ? ["questions"] : []), "check"] as Step[], at = Math.max(0, steps.indexOf(step));
  const names: Record<Step, string> = { letter: "Letter", questions: "Questions", check: "Check and send" };
  const said = questions.flatMap((row) => row._id && answers[row._id]?.trim() ? [{ id: row._id, question: row.question, answer: row.type === "yes_no" ? (answers[row._id] === "yes" ? "Yes" : "No") : answers[row._id].trim() }] : []);
  const goTo = (next: Step) => { setProblem(""); setStep(next); requestAnimationFrame(() => heading.current?.focus()); };
  // The browser checks the fields of this step before the form gets here.
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (steps[at] === "check") { void handleApply(); return; }
    if (steps[at] === "letter" && !resumeUrl) { setProblem("Choose a resume first."); return; }
    if (steps[at] === "letter" && !letterReady) { setProblem(`Your letter needs at least 30 characters.`); return; }
    goTo(steps[at + 1]);
  };
  const button = (className: string) => <Button size="lg" className={className} onClick={handleApplyClick} disabled={isApplied || checking || closed} aria-label={isApplied ? "Already applied to this job" : closed ? "This job is closed" : "Apply for this job"}>
    {isApplied ? <Check /> : !closed && <Send />}{isApplied ? "Applied" : closed ? "Closed" : checking ? "One moment…" : "Apply now"}</Button>;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {button("w-full")}
      {bar && <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-line bg-white px-4 py-3 shadow-2xl lg:hidden"><div className="min-w-0 flex-1 text-sm">{bar}</div>{button("shrink-0")}</div>}
      {stopped ? <DialogPortal><DialogPrimitive.Content aria-describedby={undefined} className="fixed inset-x-0 top-(--jh-header) bottom-0 z-[70] overflow-y-auto bg-canvas">
        <DialogTitle className="sr-only">{stopped === "no" ? "Your application was not sent" : "The connection was lost"}</DialogTitle>
        <NoticePage small picture={<IconRing icon={FileX} tone="warn" />} title={stopped === "no" ? "Your application was not sent" : "The connection was lost"} actions={<><Button onClick={() => { setStopped(""); goTo("check"); }}>Carry on</Button><Button variant="outline" onClick={() => { setStopped(""); setOpen(false); }}>Back to the job</Button></>}>
          {stopped === "no" ? "Nothing went to the employer." : "We cannot tell yet whether the employer has your application."} Your letter and answers are still here, so you can carry on where you stopped.</NoticePage></DialogPrimitive.Content></DialogPortal>
      : <DialogContent aria-describedby={undefined} className="p-0 sm:max-w-170">
        <form onSubmit={submit} className="min-w-0">
          <div className="flex flex-col gap-5 px-5 pt-6 pb-7 sm:px-7">
            <DialogTitle ref={heading} tabIndex={-1} className="mb-3 pr-14 text-2xl leading-snug font-bold tracking-[-.025em] text-ink outline-none!">{steps[at] === "check" ? "Check and send" : "Apply for this job"}<span className="sr-only">, step {at + 1} of {steps.length}</span></DialogTitle>
            <StageLine at={at} steps={steps.map((name) => names[name])} />
            <div className="rounded-xl bg-gray-100 px-4 py-3.5"><Who picture={<CompanyLogo name={companyName} src={companyLogo} className="size-10.5" />} name={jobTitle} note={[companyName, pay].filter(Boolean).join(", ")} /></div>
            {problem && <Notice tone="error">{problem}</Notice>}
            {questionsError && <Notice tone="error">The employer&rsquo;s questions could not be loaded.{" "}<button type="button" className="font-bold underline" onClick={() => void reloadQuestions()}>Try again</button></Notice>}

            <div key={steps[at]} className="jh-rise flex flex-col gap-5">
              {steps[at] === "letter" && <>
                <div className="space-y-2.5"><p className="text-field font-bold text-ink">Resume</p>
                  <div className={cn("flex flex-wrap items-center gap-3 rounded-xl px-4 py-3.5", resumeUrl ? "border-2 border-brand bg-brand-50" : "border-2 border-dashed border-line-strong bg-white")}><FileText aria-hidden="true" className="size-6 shrink-0 text-brand" strokeWidth={1.8} />
                    <div className="min-w-0 flex-1 basis-40"><p className="truncate text-sm font-bold text-ink">{resumeUrl ? resumeName : "No resume yet"}</p><p className="text-note text-ink-soft">{!resumeUrl ? "PDF or DOCX, up to 10 MB" : uploadedResumeName ? "New file, ready to send" : "From your profile"}</p></div>
                    <label className={buttonVariants({ variant: "outline", className: "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand" })}>{isUploadingResume ? "Uploading…" : resumeUrl ? "Use another file" : "Choose file"}
                      <input type="file" className="sr-only" disabled={isUploadingResume} accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => { void handleResumeFile(event.target.files?.[0]); event.target.value = ""; }} /></label></div></div>
                <Field id="coverLetter" label="Letter to the employer" hint={<span aria-live="polite">{written.toLocaleString("en-US")} of 2,000 characters</span>}>
                  <Textarea id="coverLetter" rows={5} placeholder="Why this job, and what you would bring to it." value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} minLength={30} maxLength={2000} required /></Field></>}

              {steps[at] === "questions" && <ScreeningAnswers questions={questions} answers={answers} onChange={(id, answer) => setAnswers((current) => ({ ...current, [id]: answer }))} />}

              {steps[at] === "check" && <>
                <Rows>{([["Resume", resumeUrl ? resumeName : "No resume yet", "letter"], ["Letter", <span key="letter" className="line-clamp-4 whitespace-pre-line">{coverLetter}</span>, "letter"],
                  ...(questions.length ? [["Your answers", said.length ? <span key="answers" className="flex flex-col gap-1.5">{said.map(({ id, question, answer }) => <span key={id}>{question} <span className="font-medium text-ink">{answer}</span></span>)}</span> : "None given", "questions"]] : [])] as Array<[string, React.ReactNode, Step]>).map(([label, value, part]) =>
                  <li key={label} className="flex items-center justify-between gap-4"><div className="min-w-0 flex-1"><p className="text-sm font-bold text-ink">{label}</p><div className="text-note wrap-break-word text-ink-soft">{value}</div></div><button type="button" className="min-h-8 cursor-pointer text-sm font-bold text-brand-700 hover:underline" aria-label={`Change ${label.toLowerCase()}`} onClick={() => goTo(part)}>Change</button></li>)}</Rows>
                {referral && <Notice>You came through a referral link. The employer will see who referred you.{" "}<button type="button" className="font-bold underline" onClick={() => { forgetReferral(jobId); setReferral(undefined); }}>Apply without it</button></Notice>}
                {/* Optional, server-priced checkout; no bids or ranking guarantees. */}
                {canBoost && <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 hover:border-line-strong has-checked:border-brand has-checked:bg-brand-50">
                  <input type="checkbox" checked={boostSelected} disabled={boostPriceLoading} onChange={(event) => setBoostSelected(event.target.checked)} className="mt-1" />
                  <span className="text-sm"><span className="block font-bold text-ink">Highlight my application{formattedBoostPrice && <span aria-live="polite">, {formattedBoostPrice} once</span>}</span>
                    <span className="mt-0.5 block text-note text-ink-soft">Optional. You pay on the next page. It marks your application in the employer&rsquo;s list and does not promise an interview or an offer.</span></span></label>}
                <p className="flex items-start gap-2.5 rounded-xl bg-brand-100 px-4 py-3.5 text-sm leading-normal font-medium text-brand-700"><Eye aria-hidden="true" className="size-4.75 shrink-0" />{companyName} will see your name, email, phone number and profile.</p></>}
            </div>
          </div>
          <div className="sticky bottom-0 flex justify-between gap-2.5 border-t border-line bg-gray-50 px-5 py-4.5 sm:px-7">{at ? <Button type="button" variant="outline" onClick={() => goTo(steps[at - 1])}>Back</Button> : <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>}
            {steps[at] === "check" ? <Button type="submit" loading={isLoading} disabled={questionsLoading || questionsError || !letterReady || !resumeUrl || (boostSelected && !canBoost)}>{!isLoading && <Send />}{boostSelected ? "Send and pay" : "Send application"}</Button>
              : <Button type="submit" disabled={questionsLoading || questionsError || isUploadingResume}>Next: {steps[at + 1] === "questions" ? "questions" : "check"}</Button>}</div>
        </form>
      </DialogContent>}
    </Dialog>
  );
}
