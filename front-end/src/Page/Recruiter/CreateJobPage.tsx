"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm, type FieldErrors } from "react-hook-form";
import Link from "next/link";
import { FileText, Send } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import StageLine from "@/src/components/common/StageLine";
import { AnswerHelp, CheckEverything, filledLines, JobBannerUpload, LastDay, ListPreview, SimilarPay, StepBasics, StepDescription, StepQuestions, WritingTips, type CreateJobFormValues } from "@/src/components/hiring/JobFormSteps";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Columns, Panel } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/src/components/ui/dropdown-menu";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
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
const STEPS = ["Basics", "Description", "Questions", "Check and publish"];
const NEXT = ["Next: description", "Next: questions", "Next: check"];
const FIELD_STEPS: Record<string, number> = {
  title: 1, category: 1, subcategory: 1, type: 1, location: 1, locationType: 1, country: 1,
  salaryMin: 1, salaryMax: 1, salaryPeriod: 1, salaryCurrency: 1,
  description: 2, requirements: 2, responsibilities: 2, skills: 2, benefits: 2, experienceLevel: 2, positions: 2,
  screeningQuestions: 3, applicationDeadline: 4, publishAt: 4, status: 4,
};
/** Lists are typed with empty lines in between; those are not stored. */
const cleanLists = (values: CreateJobFormValues) => ({ requirements: filledLines(values.requirements), responsibilities: filledLines(values.responsibilities), benefits: filledLines(values.benefits), skills: filledLines(values.skills) });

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
  register("requirements", { validate: (items) => !!filledLines(items).length || "Write at least one thing you look for" });
  register("skills", { validate: (items) => !!filledLines(items).length || "Add a skill" });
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
    if (new URLSearchParams(window.location.search).get("step") === "check") setCurrentStep(4);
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
    const job = Object.fromEntries(Object.entries({ ...current, ...cleanLists(current), applicationDeadline: "", bannerUrl: "",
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
      const filled = Object.fromEntries(Object.entries({ ...current, ...cleanLists(current) }).filter(([field, value]) => value !== "" || (jobId && field === "bannerUrl")));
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

  const go = (step: number) => { setCurrentStep(step); window.scrollTo({ top: 0 }); };
  const nextStep = async () => {
    const fieldGroups: Record<number, Array<keyof CreateJobFormValues>> = {
      1: ["title", "category", "subcategory", "location", "salaryMin", "salaryMax", "salaryCurrency"],
      2: ["description", "requirements", "skills", "positions"],
      3: ["screeningQuestions"],
    };
    const valid = await methods.trigger(fieldGroups[currentStep] || []);
    const { salaryMin, salaryMax } = methods.getValues();
    if (valid && currentStep === 1 && Number(salaryMin) > Number(salaryMax)) { methods.setError("salaryMax", { type: "validate", message: "This must be at least the lowest pay" }); return; }
    if (valid) go(currentStep + 1);
    else toast.error("Complete the required fields before continuing");
  };

  const onSubmit = async (data: CreateJobFormValues) => {
    if (bannerUploading) { toast.error("Finish uploading the banner before publishing"); return; }
    try {
      if (publication === "scheduled" && (!publishAt || new Date(publishAt).getTime() <= Date.now())) {
        toast.error("Choose a future publication date"); return;
      }
      setPublishError("");
      if (Number(data.salaryMin) === 0 && Number(data.salaryMax) === 0) {
        methods.setError("salaryMax", { type: "validate", message: "Enter a real salary range; a range of 0 to 0 cannot be published" });
        setCurrentStep(1); return;
      }
      if (Number(data.salaryMin) > Number(data.salaryMax)) {
        methods.setError("salaryMax", { type: "validate", message: "Maximum salary must be at least the minimum" });
        setCurrentStep(1); return;
      }
      const body = { ...data, ...cleanLists(data), screeningQuestions: cleanQuestions(data.screeningQuestions), applicationDeadline: localDeadlineToISO(data.applicationDeadline),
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
      <div className="flex flex-col gap-6">
        <PageHeader title={jobId ? "Change the job" : "Post a job"} action={<div className="flex flex-wrap gap-2.5">
          {!jobId && currentStep === 1 && <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="outline"><FileText />Use a template</Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="max-h-80">
            {jobTemplates.length ? jobTemplates.map((row) => <DropdownMenuItem key={row._id} onSelect={() => void chooseTemplate(row._id)}>{row.name}{row.builtIn ? "" : " (yours)"}</DropdownMenuItem>) : <DropdownMenuItem disabled>No templates yet</DropdownMenuItem>}</DropdownMenuContent></DropdownMenu>}
          {currentStep === 4 && <Button type="button" variant="outline" loading={savingTemplate} onClick={() => void storeTemplate()}>Save as template</Button>}
          <Button type="button" variant="outline" disabled={blocked} onClick={() => void saveDraft()}>Save draft</Button></div>}>You can save a draft at any step.</PageHeader>
        {hasStagedDraft && <Notice>You have changes that only your team can see. The public job stays as it is until you publish them.</Notice>}
        {restoredAt > 0 && <Notice>We brought back the details you entered on {new Date(restoredAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}. They are not saved yet.{" "}
          <button type="button" onClick={() => void startOver()} className="cursor-pointer font-bold underline">{jobId ? "Discard changes" : "Start over"}</button></Notice>}
        {publishError && <Notice tone="error">{publishError}</Notice>}
        {jobLoadError && <Notice tone="error">This job could not be opened. Ask your company&rsquo;s owner whether you may edit it.</Notice>}
        {isLoadingJob && <Skeleton className="h-20" />}
        <Panel as="div"><StageLine at={currentStep - 1} steps={STEPS} /></Panel>

        <FormProvider {...methods}>
          <form noValidate onSubmit={(event) => { methods.clearErrors(); void handleSubmit(onSubmit, onInvalid)(event); }}>
            <Columns className="lg:grid-cols-[minmax(0,1fr)_320px]" main={<>
              {/* The first three stay in the page while hidden, so that nothing typed is lost. */}
              <div hidden={currentStep !== 1}><StepBasics /></div>
              <div hidden={currentStep !== 2}><StepDescription /></div>
              <div hidden={currentStep !== 3}><StepQuestions /></div>
              {currentStep === 4 && <CheckEverything onStep={go} />}
              {/* Kept while hidden as well: a picture may still be on its way. */}
              <div hidden={currentStep !== 4}><Panel title="When it goes online">
                <fieldset className="flex flex-col gap-1"><legend className="sr-only">When it goes online</legend>{([["published", "Now"], ["scheduled", "On a day you choose"]] as const).map(([value, label]) =>
                  <label key={value} className="flex min-h-8 cursor-pointer items-start gap-2.5 py-1 text-field leading-normal font-medium text-ink"><input type="radio" name="publication" value={value} checked={publication === value} onChange={() => setPublication(value)} className="mt-0.5 size-4.75 shrink-0 accent-brand" />{label}</label>)}</fieldset>
                {publication === "scheduled" && <Field id="publishAt" label="Goes online on" hint="In your own time zone." className="max-w-xs"><Input id="publishAt" type="datetime-local" required value={publishAt} onChange={(event) => setPublishAt(event.target.value)} /></Field>}
                <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2"><LastDay /><JobBannerUpload onUploadingChange={setBannerUploading} /></div></Panel></div>
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                {currentStep > 1 ? <Button key="back" type="button" variant="outline" onClick={() => go(currentStep - 1)}>Back</Button> : <Button key="cancel" asChild variant="outline"><Link href="/recruiter/jobs">Cancel</Link></Button>}
                {/* Separate keys: reusing one button would turn this same click into "publish", skipping the review. */}
                {currentStep < 4 ? <Button key="next" type="button" onClick={nextStep}>{NEXT[currentStep - 1]}</Button>
                  : <Button key="publish" type="submit" loading={busy} disabled={blocked}>{!busy && <Send />}{publication === "scheduled" ? "Plan the job" : "Publish job"}</Button>}
              </div></>}
              side={currentStep === 1 ? <SimilarPay /> : currentStep === 2 ? <WritingTips /> : currentStep === 3 ? <AnswerHelp /> : <ListPreview online={(editResponse?.data as { status?: string } | undefined)?.status === "published"} />} />
          </form>
        </FormProvider>
      </div>
    </RecruiterLayout>
  );
};

export default CreateJobPage;
