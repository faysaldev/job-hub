"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm, type FieldErrors } from "react-hook-form";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { JobBannerUpload, StepBasics, StepDetails, StepList, StepRequirements, StepReview, type CreateJobFormValues } from "@/src/components/hiring/JobFormSteps";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Notice } from "@/src/components/ui/notice";
import { useAuth } from "@/src/hooks/useAuth";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { askForText, confirmAction } from "@/src/lib/confirm";
import { draftKey, dropDraft, hasContent, keepDraft, readDraft } from "@/src/lib/jobDraft";
import { cleanQuestions, questionProblem } from "@/src/lib/screening";
import { useGetTemplatesQuery, useSaveTemplateMutation, type TemplateJob } from "@/src/redux/features/hiring/hiringApi";
import { useCreateJobMutation, useGetJobByIdQuery, useUpdateJobMutation } from "@/src/redux/features/jobs/jobsApi";
import type { Job } from "@/src/types";

// Date-only inputs represent the recruiter's local calendar day, not midnight UTC.
const localDeadlineToISO = (date: string) => date ? new Date(`${date}T23:59:59.999`).toISOString() : undefined;
const localDateValue = (iso?: string) => {
  if (!iso) return "";
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}` : "";
};
const FIELD_STEPS: Record<string, number> = {
  title: 1, category: 1, subcategory: 1, type: 1, location: 1, locationType: 1,
  salaryMin: 2, salaryMax: 2, salaryPeriod: 2, salaryCurrency: 2, experienceLevel: 2,
  description: 2, positions: 2, applicationDeadline: 2,
  requirements: 3, responsibilities: 3, skills: 3, benefits: 3, screeningQuestions: 3, country: 1,
  publishAt: 4, status: 4,
};

/** Saved job or template fields as form text. */
const formValues = (saved: Record<string, any>): Omit<CreateJobFormValues, "applicationDeadline" | "bannerUrl"> => ({
  title: saved.title || "", category: saved.category || "", subcategory: saved.subcategory || "",
  type: saved.type || "full-time", location: saved.location || "", locationType: saved.locationType || "onsite", country: saved.country || "",
  salaryMin: saved.salaryMin != null ? String(saved.salaryMin) : "", salaryMax: saved.salaryMax != null ? String(saved.salaryMax) : "",
  salaryPeriod: saved.salaryPeriod || "yearly", salaryCurrency: saved.salaryCurrency || "USD", experienceLevel: saved.experienceLevel || "entry",
  description: saved.description || "", requirements: saved.requirements || [], responsibilities: saved.responsibilities || [],
  benefits: saved.benefits || [], skills: saved.skills || [], positions: saved.positions != null ? String(saved.positions) : "1",
  screeningQuestions: saved.screeningQuestions || [],
});

// ─── Main Page ────────────────────────────────────────────────────────────────

const CreateJobPage = ({ jobId }: { jobId?: string }) => {
  const { user } = useAuth();
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [createJob, { isLoading }] = useCreateJobMutation();
  const [updateJob, { isLoading: isUpdating }] = useUpdateJobMutation();
  const { data: editResponse, isFetching: isLoadingJob, isError: jobLoadError } = useGetJobByIdQuery(jobId || "", { skip: !jobId });
  const [publication, setPublication] = useState<"published" | "scheduled">("published");
  const [publishAt, setPublishAt] = useState("");
  const [publishError, setPublishError] = useState("");
  const [hasStagedDraft, setHasStagedDraft] = useState(false);
  const [bannerUploading, setBannerUploading] = useState(false);

  const methods = useForm<CreateJobFormValues>({
    defaultValues: {
      title: "",
      bannerUrl: "",
      category: "",
      subcategory: "",
      type: "full-time",
      location: "",
      locationType: "onsite",
      salaryMin: "",
      salaryMax: "",
      salaryPeriod: "yearly",
      salaryCurrency: "USD",
      experienceLevel: "entry",
      description: "",
      requirements: [],
      responsibilities: [],
      benefits: [],
      skills: [],
      applicationDeadline: "",
      positions: "1",
      country: "",
      screeningQuestions: [],
    },
  });

  const { handleSubmit, register } = methods;
  // These have no plain input. Registering them lets their errors clear once fixed; a leftover error silently blocks publishing.
  register("category", { required: "Select a category" });
  register("subcategory", { required: "Select a subcategory" });
  register("requirements", { validate: (items) => !!items?.length || "Add a requirement" });
  register("skills", { validate: (items) => !!items?.length || "Add a skill" });
  register("screeningQuestions", { validate: (questions) => questionProblem(questions) || true });
  // ── Unsaved details are kept in this browser until they are saved or cleared ──
  const userId = user?._id;
  const formKey = userId ? draftKey(userId, jobId) : "";
  const [restoredAt, setRestoredAt] = useState(0);
  const unsaved = useRef(false);
  const kept = useRef(false);
  const open = useRef(false);
  const stepRef = useRef(currentStep);
  useEffect(() => { stepRef.current = currentStep; }, [currentStep]);
  const restore = useCallback((serverSavedAt?: string) => {
    const draft = formKey ? readDraft<CreateJobFormValues>(formKey, serverSavedAt) : null;
    if (!draft) return;
    methods.reset({ ...methods.getValues(), ...draft.values }, { keepDefaultValues: true });
    setCurrentStep(Math.min(Math.max(Number(draft.step) || 1, 1), 4));
    setRestoredAt(draft.savedAt);
    unsaved.current = true;
    kept.current = true;
  }, [formKey, methods]);
  const forget = useCallback(() => { unsaved.current = false; setRestoredAt(0); if (formKey) dropDraft(formKey); }, [formKey]);
  useEffect(() => {
    if (!formKey) return;
    open.current = true;
    if (!jobId) restore();
    // "name" is only set when a person changes something, not when saved values are loaded.
    const watching = methods.watch((_, { name }) => {
      if (!name) return;
      const values = methods.getValues();
      unsaved.current = !!jobId || hasContent(values);
      if (unsaved.current) kept.current = keepDraft(formKey, values, stepRef.current); else dropDraft(formKey);
    });
    const warn = (event: BeforeUnloadEvent) => { if (unsaved.current) event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => {
      watching.unsubscribe();
      window.removeEventListener("beforeunload", warn);
      open.current = false;
      const tell = unsaved.current && kept.current;
      unsaved.current = false;
      // Waits a moment: during development React closes and reopens every page once.
      if (tell) setTimeout(() => { if (!open.current) toast.info("Your job details are not saved yet. We kept them on this device, so you can carry on later."); });
    };
  }, [formKey, jobId, methods, restore]);
  const startOver = async () => {
    if (!await confirmAction({ title: jobId ? "Discard your unsaved changes?" : "Start with an empty form?", description: "The details we kept on this device will be removed.",
      confirmLabel: jobId ? "Discard changes" : "Start over", danger: true })) return;
    forget();
    methods.reset();
    setPublishError("");
    setCurrentStep(1);
  };
  useEffect(() => {
    if (!jobId || !editResponse?.data) return;
    const saved = editResponse.data as unknown as Record<string, any>;
    const original = { ...saved, ...(saved.pendingDraft || {}) };
    setHasStagedDraft(!!saved.pendingDraft);
    methods.reset({
      ...formValues(original), bannerUrl: original.bannerUrl || "", applicationDeadline: localDateValue(original.applicationDeadline),
    });
    if (saved.status === "scheduled") setPublication("scheduled");
    if (saved.publishAt) {
      const date = new Date(saved.publishAt);
      setPublishAt(new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,16));
    }
    restore(saved.updatedAt);
  }, [editResponse, jobId, methods, restore]);

  const { data: jobTemplates = [] } = useGetTemplatesQuery("job", { skip: !user });
  const [saveTemplate, { isLoading: savingTemplate }] = useSaveTemplateMutation();
  const applyTemplate = useCallback((id: string) => {
    const chosen = jobTemplates.find((row) => row._id === id);
    if (!chosen?.job) return;
    // The banner, place, pay and deadline belong to this opening unless the template sets them.
    const { applicationDeadline, bannerUrl, location, country, salaryMin, salaryMax } = methods.getValues();
    const next = formValues(chosen.job);
    methods.reset({ ...next, applicationDeadline, bannerUrl, location: next.location || location, country: next.country || country,
      salaryMin: next.salaryMin || salaryMin, salaryMax: next.salaryMax || salaryMax }, { keepDefaultValues: true });
    unsaved.current = true;
    if (formKey) kept.current = keepDraft(formKey, methods.getValues(), stepRef.current);
    toast.success(`"${chosen.name}" applied. Check the details before publishing.`);
  }, [formKey, jobTemplates, methods]);
  const chooseTemplate = useCallback(async (id: string) => {
    if (unsaved.current && !await confirmAction({ title: "Use this template?", description: "It replaces the details you have entered.", confirmLabel: "Use template" })) return;
    applyTemplate(id);
  }, [applyTemplate]);
  const linkedTemplate = useRef(false);
  useEffect(() => {
    // Arriving from "Use" on the templates page.
    const id = new URLSearchParams(window.location.search).get("template");
    if (jobId || !id || linkedTemplate.current || !jobTemplates.length) return;
    linkedTemplate.current = true;
    void chooseTemplate(id);
  }, [chooseTemplate, jobId, jobTemplates]);
  const storeTemplate = async () => {
    const current = methods.getValues();
    const name = await askForText({ title: "Save as template", description: "Your whole hiring team can start a job from it.", confirmLabel: "Save template", input: { label: "Template name", value: current.title, maxLength: 80 } });
    if (!name) return;
    const problem = questionProblem(cleanQuestions(current.screeningQuestions));
    if (problem) { toast.error(problem); return; }
    // Blank fields are left out, so using the template keeps what is already on the form.
    const job = Object.fromEntries(Object.entries({ ...current, applicationDeadline: "", bannerUrl: "",
      screeningQuestions: cleanQuestions(current.screeningQuestions).map((row) => ({ ...row, _id: undefined })) })
      .filter(([, value]) => Array.isArray(value) ? value.length : value !== "")) as TemplateJob;
    try { await saveTemplate({ kind: "job", name, job }).unwrap(); toast.success("Template saved for your team"); }
    catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "Unable to save the template")); }
  };

  const showApiErrors = (error: unknown) => {
    const fields = apiFieldErrors(error);
    const entries = Object.entries(fields);
    if (entries.length) {
      for (const [path, message] of entries) {
        const field = path.split(".")[0]; // e.g. screeningQuestions.0.options
        if (field in FIELD_STEPS) methods.setError(field as keyof CreateJobFormValues,
          { type: "server", message: String(message) });
      }
      setCurrentStep(FIELD_STEPS[entries[0][0].split(".")[0]] || 4);
      setPublishError(entries.map(([field, message]) => `${field}: ${message}`).join(". "));
    } else setPublishError(apiErrorMessage(error, "Unable to save job"));
    toast.error(apiErrorMessage(error, "Please correct the highlighted fields"));
  };

  const saveDraft = async () => {
    if (bannerUploading) { toast.error("Finish uploading the banner before saving"); return; }
    const current = methods.getValues();
    if (!current.title.trim()) { toast.error("Enter a title before saving a draft"); return; }
    try {
      // A draft may be incomplete, but the server refuses blank text, so empty fields are left out.
      const filled = Object.fromEntries(Object.entries(current).filter(([field, value]) => value !== "" || (jobId && field === "bannerUrl")));
      const body = { ...filled, title: current.title.trim(), status: "draft", screeningQuestions: cleanQuestions(current.screeningQuestions),
        salaryMin: current.salaryMin.trim() ? Number(current.salaryMin) : undefined,
        salaryMax: current.salaryMax.trim() ? Number(current.salaryMax) : undefined,
        positions: current.positions.trim() ? Number(current.positions) : undefined,
        applicationDeadline: localDeadlineToISO(current.applicationDeadline),
      } as unknown as Partial<Job>;
      if (jobId) await updateJob({ jobId, body }).unwrap();
      else await createJob(body).unwrap();
      forget();
      toast.success(jobId ? "Draft saved. Publish it when you are ready." : "Draft saved"); router.push("/recruiter/jobs");
    } catch (error: unknown) { showApiErrors(error); }
  };

  const nextStep = async () => {
    const fieldGroups: Record<number, Array<keyof CreateJobFormValues>> = {
      1: ["title", "category", "subcategory", "location"],
      2: ["salaryMin", "salaryMax", "applicationDeadline", "description", "positions"],
      3: ["requirements", "skills", "screeningQuestions"],
    };
    const valid = await methods.trigger(fieldGroups[currentStep] || []);
    if (valid) setCurrentStep(step => Math.min(step + 1, 4));
    else toast.error("Complete the required fields before continuing");
  };
  const prevStep = useCallback(
    () => setCurrentStep((p) => Math.max(p - 1, 1)),
    [],
  );

  const onSubmit = async (data: CreateJobFormValues) => {
    if (bannerUploading) { toast.error("Finish uploading the banner before publishing"); return; }
    try {
      if (publication === "scheduled" && (!publishAt || new Date(publishAt).getTime() <= Date.now())) {
        toast.error("Choose a future publication date"); return;
      }
      setPublishError("");
      if (Number(data.salaryMin) === 0 && Number(data.salaryMax) === 0) {
        methods.setError("salaryMax", { type: "validate", message: "Enter a real salary range; a range of 0 to 0 cannot be published" });
        setCurrentStep(2); return;
      }
      if (Number(data.salaryMin) > Number(data.salaryMax)) {
        methods.setError("salaryMax", { type: "validate", message: "Maximum salary must be at least the minimum" });
        setCurrentStep(2); return;
      }
      const body = { ...data, screeningQuestions: cleanQuestions(data.screeningQuestions), applicationDeadline: localDeadlineToISO(data.applicationDeadline),
        salaryMin: Number(data.salaryMin), salaryMax: Number(data.salaryMax),
        positions: Number(data.positions), status: publication,
        ...(publication === "scheduled" ? { publishAt: new Date(publishAt).toISOString() } : {}) } as unknown as Partial<Job>;
      if (jobId) await updateJob({jobId,body}).unwrap(); else await createJob(body).unwrap();
      forget();
      toast.success(publication === "scheduled" ? "Job scheduled" : "Job published");
      router.push("/recruiter/jobs");
    } catch (error: unknown) { showApiErrors(error); }
  };

  /** Never fail in silence: open the step with the first problem and say what it is. */
  const onInvalid = (errors: FieldErrors<CreateJobFormValues>) => {
    const problems = Object.entries(errors).map(([field, error]) => ({ step: FIELD_STEPS[field] || 4, message: String(error?.message || `Check ${field}`) }))
      .sort((a, b) => a.step - b.step);
    if (!problems.length) return;
    setCurrentStep(problems[0].step);
    setPublishError(problems.map(({ message }) => message).join(". "));
    toast.error(`Not published. ${problems[0].message}`);
  };

  if (!user) return null;
  const busy = isLoading || isUpdating, blocked = busy || isLoadingJob || jobLoadError || bannerUploading;

  return (
    <RecruiterLayout>
      <div className="max-w-4xl space-y-6">
        <PageHeader kicker="Your jobs" title={jobId ? "Edit job" : "Post a job"} action={<div className="flex flex-wrap gap-2.5">
          {!jobId && <NativeSelect aria-label="Start from a job template" value="" className="h-10 w-56" onChange={(event) => { if (event.target.value) void chooseTemplate(event.target.value); }}>
            <option value="">Use a template</option>{jobTemplates.map((row) => <option key={row._id} value={row._id}>{row.name}{row.builtIn ? "" : " (your team)"}</option>)}</NativeSelect>}
          <Button type="button" variant="outline" loading={savingTemplate} onClick={() => void storeTemplate()}>Save as template</Button></div>}>Four short steps. You can save a draft at any time.</PageHeader>
        {hasStagedDraft && <Notice>You have changes that only your team can see. The public job stays as it is until you publish them.</Notice>}
        {restoredAt > 0 && <Notice>We brought back the details you entered on {new Date(restoredAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}. They are not saved yet.{" "}
          <button type="button" onClick={() => void startOver()} className="font-semibold underline">{jobId ? "Discard changes" : "Start over"}</button></Notice>}
        {publishError && <Notice tone="error">{publishError}</Notice>}
        {jobLoadError && <Notice tone="error">This job could not be opened. Ask your company&rsquo;s owner whether you may edit it.</Notice>}
        {isLoadingJob && <Skeleton className="h-20" />}
        <StepList current={currentStep} />

        <FormProvider {...methods}>
          <form noValidate onSubmit={(event) => { methods.clearErrors(); void handleSubmit(onSubmit, onInvalid)(event); }} className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-8">
            {/* The first three stay in the page while hidden, so that nothing typed is lost. */}
            <div hidden={currentStep !== 1} className="space-y-6"><StepBasics /><JobBannerUpload onUploadingChange={setBannerUploading} /></div>
            <div hidden={currentStep !== 2}><StepDetails /></div>
            <div hidden={currentStep !== 3}><StepRequirements /></div>
            {currentStep === 4 && <><StepReview />
              <fieldset className="mt-8 space-y-4 rounded-2xl bg-canvas p-5"><legend className="float-left mb-4 w-full font-semibold text-ink">When should it go live?</legend>
                <div className="clear-both flex flex-wrap gap-x-6 gap-y-3 text-sm text-ink">
                  <label className="flex items-center gap-2.5"><input type="radio" name="publication" value="published" checked={publication === "published"} onChange={() => setPublication("published")} />Right away</label>
                  <label className="flex items-center gap-2.5"><input type="radio" name="publication" value="scheduled" checked={publication === "scheduled"} onChange={() => setPublication("scheduled")} />On a day I choose</label></div>
                {publication === "scheduled" && <Field id="publishAt" label="Publish on" hint="In your own time zone." className="max-w-xs"><Input id="publishAt" type="datetime-local" required value={publishAt} onChange={(event) => setPublishAt(event.target.value)} /></Field>}</fieldset></>}
            <div className="mt-8 flex flex-wrap items-center gap-2.5 border-t border-line pt-6">
              {currentStep > 1 && <Button type="button" variant="ghost" onClick={prevStep}><ArrowLeft />Back</Button>}
              <Button type="button" variant="outline" className="ml-auto" disabled={blocked} onClick={() => void saveDraft()}>Save draft</Button>
              {/* Separate keys: reusing one button would turn this same click into "publish", skipping the review. */}
              {currentStep < 4 ? <Button key="next" type="button" onClick={nextStep}>Next<ArrowRight /></Button>
                : <Button key="publish" type="submit" loading={busy} disabled={blocked}>{publication === "scheduled" ? "Schedule job" : "Publish job"}</Button>}
            </div>
          </form>
        </FormProvider>
      </div>
    </RecruiterLayout>
  );
};

export default CreateJobPage;
