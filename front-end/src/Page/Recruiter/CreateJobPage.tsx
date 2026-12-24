"use client";
import { formatJobSalary } from "@/src/lib/jobPresentation";
import { COUNTRIES, countryName } from "@/src/lib/countries";
import { cleanQuestions, questionProblem, type ScreeningQuestion } from "@/src/lib/screening";
import SkillOptions, { SKILL_OPTIONS_ID } from "@/src/components/common/SkillOptions";
import ScreeningQuestionsEditor from "@/src/components/hiring/ScreeningQuestionsEditor";
import { useGetTemplatesQuery, useSaveTemplateMutation, type TemplateJob } from "@/src/redux/features/hiring/hiringApi";

import { memo, useRef, useCallback, useState, useEffect } from "react";
import {
  useForm,
  FormProvider,
  useWatch,
  useFormContext,
  type FieldErrors,
} from "react-hook-form";
import { useAuth } from "@/src/hooks/useAuth";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { Card } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import {
  Plus,
  Briefcase,
  MapPin,
  DollarSign,
  Clock,
  Users,
  GraduationCap,
  FileText,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  X,
  Loader2,
  Shield,
  BarChart3,
  ImagePlus,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { jobCategories } from "@/src/lib/jobCategories";
import { useCreateJobMutation, useUpdateJobMutation, useGetJobByIdQuery } from "@/src/redux/features/jobs/jobsApi";
import { toast } from "sonner";
import { confirmAction } from "@/src/lib/confirm";
import { draftKey, dropDraft, hasContent, keepDraft, readDraft } from "@/src/lib/jobDraft";
import { Job } from "@/src/types";
import { apiFieldErrors, apiErrorMessage } from "@/src/lib/apiErrors";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import { assetErrorMessage, validateAssetFile } from "@/src/lib/assetUpload";

// ─── Types ───────────────────────────────────────────────────────────────────

export type CreateJobFormValues = {
  title: string;
  bannerUrl: string;
  category: string;
  subcategory: string;
  type: string;
  location: string;
  locationType: string;
  salaryMin: string;
  salaryMax: string;
  salaryPeriod: string;
  salaryCurrency: string;
  experienceLevel: string;
  description: string;
  requirements: string[];
  responsibilities: string[];
  benefits: string[];
  skills: string[];
  applicationDeadline: string;
  positions: string;
  country: string;
  screeningQuestions: ScreeningQuestion[];
};

// ─── Shared Badge (stable, defined before use) ───────────────────────────────

const Badge = memo(
  ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => (
    <div
      className={`rounded-full border px-4 py-1.5 text-xs font-black uppercase tracking-wider ${className}`}
    >
      {children}
    </div>
  ),
);
Badge.displayName = "Badge";

// ─── Shared ListManager ───────────────────────────────────────────────────────
// Only re-renders when its own list changes (useWatch is scoped to one field)

const ListManager = memo(
  ({
    name,
    label,
    placeholder,
    icon: Icon,
    variant = "default",
  }: {
    name: "requirements" | "responsibilities" | "benefits" | "skills";
    label: string;
    placeholder: string;
    icon?: React.ElementType;
    variant?: "default" | "badge";
  }) => {
    const { setValue, getValues } = useFormContext<CreateJobFormValues>();
    const items = useWatch({ name }) as string[];
    const inputRef = useRef<HTMLInputElement>(null);

    const handleAdd = useCallback(() => {
      const val = inputRef.current?.value.trim();
      if (!val) return;
      const current = getValues(name) || [];
      const entries = name === "skills" ? val.split(/[,\n]+/) : [val];
      const next = [...current];
      for (const entry of entries) {
        const item = entry.trim();
        if (item && !next.some(existing => existing.toLowerCase() === item.toLowerCase())) next.push(item);
      }
      setValue(name, next, { shouldDirty: true, shouldValidate: true });
      if (inputRef.current) inputRef.current.value = "";
    }, [getValues, name, setValue]);

    const handleRemove = useCallback(
      (index: number) => {
        const current = getValues(name) || [];
        setValue(
          name,
          current.filter((_, i) => i !== index),
          { shouldDirty: true },
        );
      },
      [getValues, name, setValue],
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handleAdd();
        }
      },
      [handleAdd],
    );

    return (
      <div className="space-y-4">
        <label className="block text-sm font-black text-[#163B5C]">
          {label}
        </label>
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            aria-label={label}
            list={name === "skills" ? SKILL_OPTIONS_ID : undefined}
            placeholder={placeholder}
            onKeyDown={handleKeyDown}
            className="h-12 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] font-medium focus:border-[#163B5C]"
          />
          <Button
            type="button"
            onClick={handleAdd}
            className="h-12 w-12 rounded-2xl bg-[#163B5C] p-0 hover:bg-[#516C83] text-white"
          >
            <Plus className="h-5 w-5" />
          </Button>
        </div>

        {variant === "badge" ? (
          <div className="flex flex-wrap gap-2">
            {items?.map((item, index) => (
              <span
                key={`${item}-${index}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#163B5C]/10 bg-[#163B5C]/5 px-3 py-1.5 text-sm font-black text-[#163B5C]"
              >
                {item}
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  className="hover:text-red-400 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {items?.map((item, index) => (
              <div
                key={`${item}-${index}`}
                className="group flex items-center gap-3 rounded-2xl border border-[#163B5C]/10 bg-[#F6F8FB] p-3"
              >
                {Icon && <Icon className="h-4 w-4 text-[#516C83] shrink-0" />}
                <span className="flex-1 text-sm font-semibold text-[#163B5C]">
                  {item}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  className="text-[#516C83] hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  },
);
ListManager.displayName = "ListManager";

/** Optional public image; uses the same three asset operations as logos and resumes. */
const JobBannerUpload = ({ onUploadingChange }: { onUploadingChange: (value: boolean) => void }) => {
  const { setValue } = useFormContext<CreateJobFormValues>();
  const currentUrl = useWatch<CreateJobFormValues, "bannerUrl">({ name: "bannerUrl" });
  const [uploadFile, { isLoading }] = useUploadFileMutation();
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState("");
  const [error, setError] = useState("");
  useEffect(() => () => { if (localPreview) URL.revokeObjectURL(localPreview); }, [localPreview]);
  const send = async (file: File) => {
    onUploadingChange(true);
    setError("");
    try {
      const response = await uploadFile({ file, kind: "job-banner" }).unwrap();
      setValue("bannerUrl", response.data.url, { shouldDirty: true, shouldValidate: true });
      setPendingFile(null);
      setLocalPreview("");
      toast.success("Job banner ready. It will appear after you save the job.");
    } catch (failure: unknown) {
      const message = assetErrorMessage(failure, "Unable to upload job banner");
      setError(message);
      toast.error(message);
    } finally { onUploadingChange(false); }
  };
  const select = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const issue = validateAssetFile(file, "job-banner");
    if (issue) { setError(issue); return; }
    setPendingFile(file);
    setLocalPreview(URL.createObjectURL(file));
    void send(file);
  };
  return (
    <div className="mt-8 rounded-2xl border border-[#163B5C]/10 bg-[#F6F8FB] p-5">
      <p className="mb-2 flex items-center gap-2 text-sm font-black text-[#163B5C]"><ImagePlus className="h-4 w-4" />Job banner (optional)</p>
      <p className="mb-4 text-xs text-[#516C83]">JPEG, PNG or WebP up to 5 MB. The banner is public after publishing.</p>
      {(localPreview || currentUrl) && <img src={localPreview || currentUrl} alt="Job banner preview" className="mb-3 h-40 w-full rounded-xl object-cover" />}
      <div className="flex flex-wrap items-center gap-3">
        <label className="cursor-pointer rounded-lg border border-[#163B5C]/20 bg-white px-4 py-2 text-sm font-semibold text-[#163B5C] focus-within:ring-2 focus-within:ring-[#163B5C]">
          {isLoading ? "Uploading..." : "Choose banner"}
          <input type="file" className="sr-only" disabled={isLoading}
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={select} />
        </label>
        {currentUrl && !pendingFile && <button type="button" onClick={() => setValue("bannerUrl", "", { shouldDirty: true })} className="text-xs font-semibold text-red-700">Remove banner</button>}
        {pendingFile && error && <Button type="button" variant="outline" disabled={isLoading} onClick={() => void send(pendingFile)}>Retry upload</Button>}
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-red-700">Banner not saved: {error}</p>}
      {pendingFile && !error && <p role="status" className="mt-2 text-xs text-[#516C83]">Uploading to R2…</p>}
    </div>
  );
};

// ─── Step 1: Basic Info ───────────────────────────────────────────────────────

const StepBasicInfo = memo(() => {
  const {
    register,
    setValue,
    watch,
    formState: { errors },
  } = useFormContext<CreateJobFormValues>();
  const watchedCategory = watch("category"); // scoped — only re-renders this step

  return (
    <div className="animate-in fade-in space-y-8 duration-500">
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-black text-[#163B5C]">
          <Sparkles className="h-4 w-4 text-[#516C83]" /> Job Title *
        </label>
        <Input
          {...register("title", { required: "Title is required" })}
          placeholder="e.g. Senior Frontend Architect"
          className="h-14 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] px-6 text-lg font-medium focus:border-[#163B5C] focus:ring-4 focus:ring-[#163B5C]/5"
        />
        {errors.title && (
          <p className="ml-2 text-xs font-bold text-red-500">
            {errors.title.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-black text-[#163B5C]">
            Category *
          </label>
          <Select
            value={watch("category") || undefined}
            onValueChange={(val) => {
              if (!val) return; // A select reports an empty value while its choices load.
              setValue("category", val, { shouldValidate: true, shouldDirty: true });
              setValue("subcategory", "");
            }}
          >
            <SelectTrigger className="h-14 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] px-6 font-medium">
              <SelectValue placeholder="Select Industry" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-none p-2 shadow-2xl">
              {jobCategories.map((cat) => (
                <SelectItem
                  key={cat.id}
                  value={cat.id}
                  className="rounded-xl focus:bg-[#163B5C]/5"
                >
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.category && <p role="alert" className="text-xs text-red-600">{errors.category.message}</p>}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-black text-[#163B5C]">
            Subcategory *
          </label>
          <select
            aria-label="Job subcategory"
            value={watch("subcategory") || ""}
            disabled={!watchedCategory}
            onChange={(event) => setValue("subcategory", event.target.value, { shouldValidate: true, shouldDirty: true })}
            className="h-14 w-full rounded-2xl border border-[#163B5C]/10 bg-[#F6F8FB] px-6 text-sm font-medium text-[#163B5C] focus-visible:outline-2 focus-visible:outline-blue-700 disabled:opacity-50"
          >
            <option value="">Choose a specialization</option>
            {jobCategories.find(c => c.id === watchedCategory)?.subcategories.map(sub =>
              <option key={sub.id} value={sub.id}>{sub.name}</option>)}
          </select>
          {errors.subcategory && <p role="alert" className="text-xs text-red-600">{errors.subcategory.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-black text-[#163B5C]">
            Work Arrangement *
          </label>
          <Select
            value={watch("locationType") || "onsite"}
            onValueChange={(val) => { if (val) setValue("locationType", val, { shouldValidate: true, shouldDirty: true }); }}
          >
            <SelectTrigger className="h-14 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] px-6 font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-none p-2 shadow-2xl">
              <SelectItem value="onsite" className="rounded-xl">
                On-site
              </SelectItem>
              <SelectItem value="remote" className="rounded-xl">
                Remote
              </SelectItem>
              <SelectItem value="hybrid" className="rounded-xl">
                Hybrid
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-black text-[#163B5C]">
            Job Type *
          </label>
          <Select
            value={watch("type") || "full-time"}
            onValueChange={(val) => { if (val) setValue("type", val, { shouldValidate: true, shouldDirty: true }); }}
          >
            <SelectTrigger className="h-14 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] px-6 font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-none p-2 shadow-2xl">
              <SelectItem value="full-time" className="rounded-xl">
                Full-Time
              </SelectItem>
              <SelectItem value="part-time" className="rounded-xl">
                Part-Time
              </SelectItem>
              <SelectItem value="contract" className="rounded-xl">
                Contract
              </SelectItem>
              <SelectItem value="freelance" className="rounded-xl">
                Freelance
              </SelectItem>
              <SelectItem value="internship" className="rounded-xl">
                Internship
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-black text-[#163B5C]">
          Primary Location *
        </label>
        <div className="relative group">
          <MapPin className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-[#516C83] group-focus-within:text-[#163B5C] transition-colors" />
          <Input
            {...register("location", { required: "Location is required" })}
            placeholder="e.g. San Francisco, CA or Remote"
            className="h-14 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] pl-14 font-medium"
          />
        </div>
        {errors.location && <p role="alert" className="text-xs text-red-600">{errors.location.message}</p>}
      </div>
      <div className="space-y-2">
        <label htmlFor="job-country" className="text-sm font-black text-[#163B5C]">Country</label>
        <select id="job-country" {...register("country")} className="h-14 w-full rounded-2xl border border-[#163B5C]/10 bg-[#F6F8FB] px-5 font-medium">
          <option value="">Not specified</option>{COUNTRIES.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}</select>
        <p className="text-xs text-[#516C83]">Google Jobs needs a country to show this job. For remote work, choose where candidates must live.</p>
      </div>
    </div>
  );
});
StepBasicInfo.displayName = "StepBasicInfo";

// ─── Step 2: Details ──────────────────────────────────────────────────────────

const StepDetails = memo(() => {
  const { register, setValue, watch, formState: { errors } } = useFormContext<CreateJobFormValues>();

  return (
    <div className="animate-in fade-in space-y-8 duration-500">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-black text-[#163B5C]">
            Experience Level *
          </label>
          <Select
            value={watch("experienceLevel") || "entry"}
            onValueChange={(val) => { if (val) setValue("experienceLevel", val, { shouldValidate: true, shouldDirty: true }); }}
          >
            <SelectTrigger className="h-14 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] px-6 font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-none p-2 shadow-2xl">
              <SelectItem value="entry" className="rounded-xl">
                Entry Level (0-2y)
              </SelectItem>
              <SelectItem value="junior" className="rounded-xl">
                Junior (2-4y)
              </SelectItem>
              <SelectItem value="mid" className="rounded-xl">
                Mid Level (4-6y)
              </SelectItem>
              <SelectItem value="senior" className="rounded-xl">
                Senior (6-10y)
              </SelectItem>
              <SelectItem value="lead" className="rounded-xl">
                Lead/Principal (10y+)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-black text-[#163B5C]">
            Open Positions *
          </label>
          <div className="relative">
            <Users className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-[#516C83]" />
            <Input
              type="number"
              {...register("positions", { required: "Enter a position count", min: { value: 1, message: "At least one opening is required" } })}
              className="h-14 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] pl-14 font-medium"
            />
          </div>
          {errors.positions && <p role="alert" className="text-xs text-red-600">{errors.positions.message}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-black text-[#163B5C]">
          Compensation Package
        </label>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="relative">
            <DollarSign className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-[#516C83]" />
            <Input
              type="number"
              {...register("salaryMin", { required: "Enter a minimum salary" })}
              placeholder="Min"
              className="h-14 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] pl-14 font-medium"
            />
          </div>
          <div className="relative">
            <DollarSign className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-[#516C83]" />
            <Input
              type="number"
              {...register("salaryMax", { required: "Enter a maximum salary" })}
              placeholder="Max"
              className="h-14 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] pl-14 font-medium"
            />
          </div>
          <Select
            value={watch("salaryPeriod") || "yearly"}
            onValueChange={(val) => { if (val) setValue("salaryPeriod", val, { shouldValidate: true, shouldDirty: true }); }}
          >
            <SelectTrigger className="h-14 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] px-6 font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-none p-2 shadow-2xl">
              <SelectItem value="hourly" className="rounded-xl">
                per hour
              </SelectItem>
              <SelectItem value="daily" className="rounded-xl">
                per day
              </SelectItem>
              <SelectItem value="weekly" className="rounded-xl">
                per week
              </SelectItem>
              <SelectItem value="monthly" className="rounded-xl">
                per month
              </SelectItem>
              <SelectItem value="yearly" className="rounded-xl">
                per year
              </SelectItem>
            </SelectContent>
          </Select>
          <Input
            aria-label="Salary currency (3-letter code)"
            list="salary-currencies"
            maxLength={3}
            {...register("salaryCurrency", { setValueAs: (value: string) => (value || "USD").trim().toUpperCase(),
              pattern: { value: /^[A-Za-z]{3}$/, message: "Use a 3-letter code such as USD" } })}
            className="h-14 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] px-6 font-medium uppercase"
          />
          <datalist id="salary-currencies">
            {["USD", "EUR", "GBP", "BDT", "INR", "AED", "CAD", "AUD"].map((code) => <option key={code} value={code} />)}
          </datalist>
        </div>
        {errors.salaryCurrency && <p role="alert" className="text-xs text-red-600">Currency: {errors.salaryCurrency.message}</p>}
        {errors.salaryMin && <p role="alert" className="text-xs text-red-600">Minimum salary: {errors.salaryMin.message}</p>}
        {errors.salaryMax && <p role="alert" className="text-xs text-red-600">Maximum salary: {errors.salaryMax.message}</p>}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-black text-[#163B5C]">
          Application Deadline *
        </label>
        <div className="relative">
          <Clock className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-[#516C83]" />
          <Input
            type="date"
            {...register("applicationDeadline", { required: "Choose an application deadline" })}
            className="h-14 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] pl-14 font-medium"
          />
        </div>
        <p className="text-xs text-[#516C83]">Applications close at 11:59 PM in your local time on this date.</p>
        {errors.applicationDeadline && <p role="alert" className="text-xs text-red-600">{errors.applicationDeadline.message}</p>}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-black text-[#163B5C]">
          Role Description *
        </label>
        <Textarea
          {...register("description", { required: "Describe the role" })}
          placeholder="Paint a picture of the ideal candidate and the impact they'll make..."
          className="min-h-[250px] resize-none rounded-3xl border-[#163B5C]/10 bg-[#F6F8FB] p-8 font-medium leading-relaxed"
        />
        {errors.description && <p role="alert" className="text-xs text-red-600">{errors.description.message}</p>}
      </div>
    </div>
  );
});
StepDetails.displayName = "StepDetails";

// ─── Step 3: Requirements ─────────────────────────────────────────────────────

const StepRequirements = memo(() => {
  const { formState: { errors }, setValue, clearErrors } = useFormContext<CreateJobFormValues>();
  const questions = useWatch<CreateJobFormValues, "screeningQuestions">({ name: "screeningQuestions" });
  return <div className="animate-in fade-in space-y-10 duration-500">
    <SkillOptions />
    {errors.requirements && <p role="alert" className="text-xs text-red-600">Requirements: {errors.requirements.message}</p>}
    {errors.skills && <p role="alert" className="text-xs text-red-600">Skills: {errors.skills.message}</p>}
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
      <ListManager
        name="requirements"
        label="Key Requirements"
        placeholder="e.g. 5+ years React experience"
        icon={CheckCircle}
      />
      <ListManager
        name="responsibilities"
        label="Main Responsibilities"
        placeholder="e.g. Lead frontend architecture"
        icon={FileText}
      />
    </div>
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
      <ListManager
        name="skills"
        label="Technical Skills"
        placeholder="TypeScript, GraphQL (commas create separate skills)"
        variant="badge"
      />
      <ListManager
        name="benefits"
        label="Benefits & Perks"
        placeholder="e.g. Remote-first culture"
        icon={Sparkles}
      />
    </div>
    <ScreeningQuestionsEditor value={questions || []} error={errors.screeningQuestions?.message}
      onChange={(next) => { setValue("screeningQuestions", next, { shouldDirty: true }); clearErrors("screeningQuestions"); }} />
  </div>;
});
StepRequirements.displayName = "StepRequirements";

// ─── Step 4: Review ───────────────────────────────────────────────────────────
// Uses targeted useWatch per field — NOT watch() which subscribes to everything

const StepReview = memo(() => {
  // Each useWatch subscribes only to its field — zero cross-field re-renders
  const title = useWatch<CreateJobFormValues, "title">({ name: "title" });
  const bannerUrl = useWatch<CreateJobFormValues, "bannerUrl">({ name: "bannerUrl" });
  const type = useWatch<CreateJobFormValues, "type">({ name: "type" });
  const experienceLevel = useWatch<CreateJobFormValues, "experienceLevel">({
    name: "experienceLevel",
  });
  const salaryMin = useWatch<CreateJobFormValues, "salaryMin">({
    name: "salaryMin",
  });
  const salaryMax = useWatch<CreateJobFormValues, "salaryMax">({
    name: "salaryMax",
  });
  const salaryCurrency = useWatch<CreateJobFormValues, "salaryCurrency">({ name: "salaryCurrency" });
  const salaryPeriod = useWatch<CreateJobFormValues, "salaryPeriod">({
    name: "salaryPeriod",
  });
  const location = useWatch<CreateJobFormValues, "location">({
    name: "location",
  });
  const locationType = useWatch<CreateJobFormValues, "locationType">({
    name: "locationType",
  });
  const positions = useWatch<CreateJobFormValues, "positions">({
    name: "positions",
  });
  const applicationDeadline = useWatch<
    CreateJobFormValues,
    "applicationDeadline"
  >({ name: "applicationDeadline" });
  const description = useWatch<CreateJobFormValues, "description">({
    name: "description",
  });
  const requirements = useWatch<CreateJobFormValues, "requirements">({
    name: "requirements",
  });
  const skills = useWatch<CreateJobFormValues, "skills">({ name: "skills" });
  const responsibilities = useWatch<CreateJobFormValues, "responsibilities">({ name: "responsibilities" });
  const benefits = useWatch<CreateJobFormValues, "benefits">({ name: "benefits" });
  const category = useWatch<CreateJobFormValues, "category">({ name: "category" });
  const subcategory = useWatch<CreateJobFormValues, "subcategory">({ name: "subcategory" });
  const country = useWatch<CreateJobFormValues, "country">({ name: "country" });
  const questions = cleanQuestions(useWatch<CreateJobFormValues, "screeningQuestions">({ name: "screeningQuestions" }));

  return (
    <div className="animate-in fade-in space-y-10 duration-500">
      {/* Hero card */}
      {bannerUrl && <img src={bannerUrl} alt="Job banner" className="h-44 w-full rounded-2xl object-cover" />}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#163B5C] to-[#516C83] p-8 text-white shadow-2xl shadow-[#163B5C]/20 md:p-10">
        <div className="absolute right-0 top-0 h-32 w-32 rounded-bl-[3rem] bg-white/10" />
        <div className="relative space-y-6">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="space-y-2">
              <h3 className="text-3xl font-black tracking-tight md:text-4xl">
                {title || "Untitled Position"}
              </h3>
              <p className="text-sm text-white/80">{jobCategories.find(cat => cat.id === category)?.name || category} · {jobCategories.find(cat => cat.id === category)?.subcategories.find(sub => sub.id === subcategory)?.name || subcategory}</p>
              <div className="flex flex-wrap gap-3">
                <Badge className="bg-white/20 text-white border-none backdrop-blur-md rounded-lg">
                  {type}
                </Badge>
                <Badge className="bg-white/20 text-white border-none backdrop-blur-md rounded-lg">
                  {experienceLevel}
                </Badge>
              </div>
            </div>
            <div className="lg:text-right">
              <p className="text-sm font-bold opacity-70 uppercase tracking-widest">
                Compensation
              </p>
              <p className="text-3xl font-black">
                {formatJobSalary(Number(salaryMin || 0), Number(salaryMax || 0), salaryPeriod, false, salaryCurrency)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 border-t border-white/10 pt-6">
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 opacity-70" />
              <span className="font-bold">
                {location}{country ? `, ${countryName(country)}` : ""} ({locationType})
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 opacity-70" />
              <span className="font-bold">
                {positions} Opening{Number(positions) !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 opacity-70" />
              <span className="font-bold">Deadline: {applicationDeadline}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 px-1 md:grid-cols-2 md:px-4">
        <div className="space-y-4">
          <h4 className="flex items-center gap-2 text-lg font-black text-[#163B5C]">
            <div className="h-6 w-1.5 rounded-full bg-[#163B5C]" /> Description
          </h4>
          <p className="text-[#516C83] font-medium leading-relaxed whitespace-pre-wrap">
            {description}
          </p>
        </div>

        <div className="space-y-10">
          <div className="space-y-4">
            <h4 className="text-lg font-black text-[#163B5C]">Requirements</h4>
            <div className="space-y-2">
              {requirements?.map((req, i) => (
                <div key={i} className="flex items-start gap-3">
                  <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                  <span className="text-[#516C83] font-medium">{req}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-lg font-black text-[#163B5C]">Responsibilities</h4>
            {responsibilities?.length ? <ul className="list-disc space-y-1 pl-5 text-sm text-[#516C83]">{responsibilities.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p className="text-sm text-slate-500">Not specified</p>}
          </div>
          <div className="space-y-4">
            <h4 className="text-lg font-black text-[#163B5C]">Benefits & Perks</h4>
            {benefits?.length ? <ul className="list-disc space-y-1 pl-5 text-sm text-[#516C83]">{benefits.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p className="text-sm text-slate-500">Not specified</p>}
          </div>
          <div className="space-y-4">
            <h4 className="text-lg font-black text-[#163B5C]">Screening questions</h4>
            {questions.length ? <ol className="list-decimal space-y-1 pl-5 text-sm text-[#516C83]">{questions.map((row, i) => <li key={i}>{row.question}{row.knockout && <span className="font-semibold text-amber-800"> (must-have)</span>}</li>)}</ol> : <p className="text-sm text-slate-500">None</p>}
          </div>
          <div className="space-y-4">
            <h4 className="text-lg font-black text-[#163B5C]">Core Skills</h4>
            <div className="flex flex-wrap gap-2">
              {skills?.map((skill, i) => (
                <Badge
                  key={i}
                  className="bg-[#163B5C]/5 text-[#163B5C] border-none font-bold rounded-lg px-4 py-1.5"
                >
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
StepReview.displayName = "StepReview";

// ─── Progress Bar ─────────────────────────────────────────────────────────────

const STEPS = [
  { number: 1, title: "Basic Info", icon: Briefcase },
  { number: 2, title: "Details", icon: FileText },
  { number: 3, title: "Requirements", icon: GraduationCap },
  { number: 4, title: "Review", icon: CheckCircle },
] as const;

const ProgressBar = memo(({ currentStep }: { currentStep: number }) => {
  const progressRatio = (currentStep - 1) / (STEPS.length - 1);

  return (
    <div className="relative mb-10 rounded-3xl border border-[#163B5C]/10 bg-white/95 p-5 shadow-sm backdrop-blur md:mb-12 md:p-6">
      <div className="absolute left-6 right-6 top-[2.75rem] h-1 rounded-full bg-[#E1E8EF]" />
      <div
        className="absolute left-6 top-[2.75rem] h-1 rounded-full bg-gradient-to-r from-[#163B5C] to-[#516C83] transition-all duration-500"
        style={{ width: `calc((100% - 3rem) * ${progressRatio})` }}
      />
      <div className="relative flex justify-between">
        {STEPS.map((step) => {
          const active = currentStep >= step.number;
          return (
            <div key={step.number} className="flex flex-col items-center">
              <div
                className={`z-10 flex h-12 w-12 items-center justify-center rounded-2xl transition-all duration-500 ${
                  active
                    ? "border-2 border-[#163B5C] bg-white text-[#163B5C] shadow-xl shadow-[#163B5C]/10"
                    : "border-2 border-[#E1E8EF] bg-white text-[#516C83]/30"
                }`}
              >
                <step.icon className="h-5 w-5" />
              </div>
              <span
                className={`mt-3 hidden text-xs font-black uppercase tracking-widest sm:block ${
                  active ? "text-[#163B5C]" : "text-[#516C83]/35"
                }`}
              >
                {step.title}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
});
ProgressBar.displayName = "ProgressBar";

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
    const name = window.prompt("Name this template", current.title)?.trim();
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
      toast.success(jobId ? "Draft changes saved — publish when ready" : "Draft saved"); router.push("/recruiter/jobs");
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
        methods.setError("salaryMax", { type: "validate", message: "Enter a real salary range; $0-$0 cannot be published" });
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
      toast.success(publication === "scheduled" ? "Job scheduled successfully" : "Job published successfully");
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

  return (
    <RecruiterLayout>
      <div className="mx-auto max-w-6xl space-y-8 pb-20">
        <section className="relative overflow-hidden rounded-3xl bg-[#163B5C] p-7 text-white shadow-2xl shadow-[#163B5C]/20 md:p-9">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.08)_1px,transparent_1px)] bg-[size:56px_56px]" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/20 to-transparent" />
          <div className="relative z-10 grid gap-7 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-bold text-white/90 backdrop-blur-sm">
                <Shield className="h-4 w-4" />
                <span>Opportunity Builder</span>
              </div>
              <h1 className="text-3xl font-black tracking-tight md:text-5xl">
                {jobId ? "Edit Opportunity" : "Create Opportunity"}
              </h1>
              <p className="mt-3 max-w-2xl text-base font-medium leading-7 text-white/75">
                Build a complete job post with clear role details, compensation,
                requirements, and review-ready publishing.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Button
                className="h-12 rounded-2xl bg-white px-6 font-black text-[#163B5C] hover:bg-[#E1E8EF]"
                onClick={() => router.push("/recruiter/jobs")}
              >
                <Briefcase className="mr-2 h-4 w-4" />
                View Jobs
              </Button>
              <Button
                variant="outline"
                onClick={() => router.back()}
                className="h-12 rounded-2xl border-white/30 bg-transparent px-6 font-black text-white hover:bg-white/10"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              label: "Structured Steps",
              value: "4",
              detail: "Basic info to final review",
              icon: BarChart3,
            },
            {
              label: "Reusable Lists",
              value: "Live",
              detail: "Skills, benefits, and requirements",
              icon: Sparkles,
            },
            {
              label: "Publish Flow",
              value: "API",
              detail: "Uses your existing create-job mutation",
              icon: CheckCircle,
            },
          ].map((item) => (
            <Card
              key={item.label}
              className="rounded-3xl border border-[#163B5C]/10 bg-white/95 p-5 shadow-sm backdrop-blur"
            >
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#163B5C]/10 text-[#163B5C]">
                <item.icon className="h-5 w-5" />
              </div>
              <p className="text-2xl font-black text-[#163B5C]">{item.value}</p>
              <p className="mt-1 text-xs font-black uppercase tracking-widest text-[#516C83]">
                {item.label}
              </p>
              <p className="mt-2 text-sm font-medium text-[#516C83]/80">
                {item.detail}
              </p>
            </Card>
          ))}
        </div>

        {hasStagedDraft && <p role="status" className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">You have private draft changes. The existing public listing remains unchanged until you publish these edits.</p>}
        {restoredAt > 0 && <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          <span>We brought back the details you entered on {new Date(restoredAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}. They are not saved yet.</span>
          <button type="button" onClick={() => void startOver()} className="font-semibold underline">{jobId ? "Discard changes" : "Start over"}</button></div>}
        {publishError && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{publishError}</div>}
        {jobLoadError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">Unable to load this job for editing. Check your company permissions.</p>}
        {isLoadingJob && <div className="h-20 animate-pulse rounded-lg bg-slate-100" aria-label="Loading job"/>}
        <div className="flex flex-wrap items-center gap-3">
          {!jobId && <select aria-label="Start from a job template" value="" className="h-11 w-full rounded-xl sm:w-72 border border-[#163B5C]/20 bg-white px-4 text-sm font-medium text-[#163B5C]"
            onChange={(event) => { if (event.target.value) void chooseTemplate(event.target.value); }}>
            <option value="">Start from a template…</option>
            {jobTemplates.map((row) => <option key={row._id} value={row._id}>{row.name}{row.builtIn ? "" : " (your team)"}</option>)}</select>}
          <Button type="button" variant="outline" disabled={savingTemplate} onClick={() => void storeTemplate()} className="h-11 rounded-xl border-[#163B5C]/20 font-semibold text-[#163B5C]">Save as template</Button>
        </div>
        <ProgressBar currentStep={currentStep} />

        <FormProvider {...methods}>
          <form onSubmit={(event) => { methods.clearErrors(); void handleSubmit(onSubmit, onInvalid)(event); }}>
            <Card className="relative overflow-hidden rounded-3xl border border-[#163B5C]/10 bg-white/95 p-6 shadow-2xl shadow-[#163B5C]/10 backdrop-blur md:p-10 lg:p-12">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#163B5C] to-[#516C83]" />

              {/* Mount all steps but hide inactive — avoids RHF field unmount/remount */}
              <div className={currentStep === 1 ? "block" : "hidden"}>
                <StepBasicInfo />
                <JobBannerUpload onUploadingChange={setBannerUploading} />
              </div>
              <div className={currentStep === 2 ? "block" : "hidden"}>
                <StepDetails />
              </div>
              <div className={currentStep === 3 ? "block" : "hidden"}>
                <StepRequirements />
              </div>
              <div className={currentStep === 4 ? "block" : "hidden"}>
                <StepReview />
              </div>

              {currentStep === 4 && <fieldset className="mt-8 space-y-3 rounded-xl border border-[#d9e3ea] bg-[#f7f9fb] p-5">
                <legend className="px-2 text-sm font-semibold text-[#163B5C]">Publication</legend>
                <label className="mr-5 inline-flex items-center gap-2 text-sm text-slate-700"><input type="radio" name="publication" value="published" checked={publication==="published"} onChange={()=>setPublication("published")}/> Publish immediately</label>
                <label className="inline-flex items-center gap-2 text-sm text-slate-700"><input type="radio" name="publication" value="scheduled" checked={publication==="scheduled"} onChange={()=>setPublication("scheduled")}/> Schedule publication</label>
                {publication === "scheduled" && <label className="block text-sm text-slate-700">Publish on
                  <input type="datetime-local" required className="mt-1 block w-full max-w-xs rounded-lg border border-slate-300 bg-white p-2" value={publishAt} onChange={e=>setPublishAt(e.target.value)}/>
                  <span className="mt-1 block text-xs text-slate-500">Times use your local timezone. The existing backend scheduler must run to publish scheduled jobs.</span></label>}
              </fieldset>}
              {/* Navigation */}
              <div className="mt-16 flex flex-col-reverse gap-3 border-t border-[#163B5C]/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={prevStep}
                  disabled={currentStep === 1}
                  className="h-12 rounded-2xl px-6 font-black text-[#516C83] disabled:opacity-0"
                >
                  <ArrowLeft className="mr-3 h-5 w-5" /> Previous Step
                </Button>

                <Button type="button" variant="outline" disabled={isLoading || isUpdating || isLoadingJob || jobLoadError || bannerUploading} onClick={() => void saveDraft()} className="h-12 rounded-xl border-[#163B5C]/20 px-5 text-[#163B5C]">Save draft</Button>
                {currentStep < 4 ? (
                  // Separate keys: reusing one button would turn this same click into "publish", skipping the review.
                  <Button
                    key="next"
                    type="button"
                    onClick={nextStep}
                    className="h-12 rounded-2xl bg-[#163B5C] px-8 font-black text-white shadow-xl shadow-[#163B5C]/20 transition-all hover:-translate-y-0.5 hover:bg-[#516C83]"
                  >
                    Next Step <ArrowRight className="ml-3 h-5 w-5" />
                  </Button>
                ) : (
                  <Button
                    key="publish"
                    type="submit"
                    disabled={isLoading || isUpdating || isLoadingJob || jobLoadError || bannerUploading}
                    className="h-12 rounded-2xl bg-gradient-to-r from-[#163B5C] to-[#516C83] px-10 font-black text-white shadow-xl shadow-[#163B5C]/20 transition-all hover:-translate-y-0.5 hover:from-[#0C2C48] hover:to-[#3b5a71]"
                  >
                    {isLoading ? (
                      <Loader2 className="mr-3 h-5 w-5 animate-spin" />
                    ) : (
                      <CheckCircle className="mr-3 h-5 w-5" />
                    )}
                    {publication === "scheduled" ? "Schedule Opportunity" : "Publish Opportunity"}
                  </Button>
                )}
              </div>
            </Card>
          </form>
        </FormProvider>
      </div>
    </RecruiterLayout>
  );
};

export default CreateJobPage;
