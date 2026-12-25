"use client";
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { CalendarDays, Check, MapPin, Plus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import SkillOptions, { SKILL_OPTIONS_ID } from "@/src/components/common/SkillOptions";
import FieldError, { errorProps } from "@/src/components/feedback/FieldError";
import { Fact } from "@/src/components/public/DetailHeader";
import { Badge } from "@/src/components/ui/badge";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { assetErrorMessage, validateAssetFile } from "@/src/lib/assetUpload";
import { COUNTRIES, countryName } from "@/src/lib/countries";
import { jobCategories } from "@/src/lib/jobCategories";
import { formatJobSalary, jobWord } from "@/src/lib/jobPresentation";
import type { ScreeningQuestion } from "@/src/lib/screening";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import ScreeningQuestionsEditor from "./ScreeningQuestionsEditor";

export type CreateJobFormValues = {
  title: string; bannerUrl: string; category: string; subcategory: string; type: string; location: string; locationType: string; country: string;
  salaryMin: string; salaryMax: string; salaryPeriod: string; salaryCurrency: string; experienceLevel: string; description: string;
  requirements: string[]; responsibilities: string[]; benefits: string[]; skills: string[]; applicationDeadline: string; positions: string;
  screeningQuestions: ScreeningQuestion[];
};
const LEVELS = { entry: "Entry level (0 to 2 years)", junior: "Junior (2 to 4 years)", mid: "Mid level (4 to 6 years)", senior: "Senior (6 to 10 years)", lead: "Lead (10 years or more)" };
const PLACES = { onsite: "On site", remote: "Remote", hybrid: "Hybrid" };
const TYPES = { "full-time": "Full time", "part-time": "Part time", contract: "Contract", freelance: "Freelance", internship: "Internship" };
const PERIODS = { hourly: "Per hour", daily: "Per day", weekly: "Per week", monthly: "Per month", yearly: "Per year" };

function Choice({ name, label, options }: { name: "type" | "locationType" | "experienceLevel" | "salaryPeriod"; label: string; options: Record<string, string> }) {
  const { register } = useFormContext<CreateJobFormValues>();
  return <Field id={name} label={label}><NativeSelect id={name} {...register(name)}>{Object.entries(options).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</NativeSelect></Field>;
}

/** A list that grows one line at a time. Skills may be typed with commas between them. */
const ListField = memo(({ name, label, placeholder, required }: { name: "requirements" | "responsibilities" | "benefits" | "skills"; label: string; placeholder: string; required?: boolean }) => {
  const { setValue, getValues, formState: { errors } } = useFormContext<CreateJobFormValues>();
  const items = (useWatch({ name }) as string[]) || [], box = useRef<HTMLInputElement>(null), problem = errors[name]?.message as string | undefined;
  const add = () => {
    const text = box.current?.value.trim();
    if (!text || !box.current) return;
    const next = [...(getValues(name) || [])];
    for (const entry of name === "skills" ? text.split(/[,\n]+/) : [text]) {
      const item = entry.trim();
      if (item && !next.some((known) => known.toLowerCase() === item.toLowerCase())) next.push(item);
    }
    setValue(name, next, { shouldDirty: true, shouldValidate: true });
    box.current.value = ""; box.current.focus();
  };
  const remove = (index: number) => setValue(name, items.filter((_, at) => at !== index), { shouldDirty: true });
  const close = (item: string, index: number) => <button type="button" aria-label={`Remove ${item}`} className="shrink-0 rounded-full p-1 text-ink-soft hover:bg-gray-200 hover:text-ink" onClick={() => remove(index)}><X aria-hidden="true" className="size-3.5" /></button>;
  return (
    <div><Field id={`list-${name}`} label={label} error={problem} required={required}><div className="flex gap-2.5">
      <Input ref={box} id={`list-${name}`} list={name === "skills" ? SKILL_OPTIONS_ID : undefined} placeholder={placeholder} {...errorProps(`list-${name}`, problem)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }} />
      <Button type="button" variant="outline" onClick={add}><Plus />Add</Button></div></Field>
      {items.length > 0 && <ul className={cn("mt-3", name === "skills" ? "flex flex-wrap gap-2" : "space-y-2")}>{items.map((item, index) => name === "skills"
        ? <li key={item}><Badge variant="brand" className="py-1 pr-1.5 pl-3 text-sm">{item}{close(item, index)}</Badge></li>
        : <li key={item} className="flex items-start gap-3 rounded-xl bg-canvas px-4 py-2.5 text-sm leading-6 text-ink"><span className="min-w-0 flex-1 wrap-break-word">{item}</span>{close(item, index)}</li>)}</ul>}</div>
  );
});
ListField.displayName = "ListField";

/** Optional public image; uses the same three asset operations as logos and resumes. */
export function JobBannerUpload({ onUploadingChange }: { onUploadingChange: (value: boolean) => void }) {
  const { setValue } = useFormContext<CreateJobFormValues>(), saved = useWatch<CreateJobFormValues, "bannerUrl">({ name: "bannerUrl" });
  const [uploadFile, { isLoading }] = useUploadFileMutation();
  const [pending, setPending] = useState<File | null>(null), [preview, setPreview] = useState(""), [error, setError] = useState("");
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const send = async (file: File) => {
    onUploadingChange(true); setError("");
    try {
      const response = await uploadFile({ file, kind: "job-banner" }).unwrap();
      setValue("bannerUrl", response.data.url, { shouldDirty: true, shouldValidate: true });
      setPending(null); setPreview("");
      toast.success("Banner added. It appears once you save the job.");
    } catch (failure: unknown) { const message = assetErrorMessage(failure, "The banner could not be uploaded"); setError(message); toast.error(message); }
    finally { onUploadingChange(false); }
  };
  const choose = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const issue = validateAssetFile(file, "job-banner");
    if (issue) { setError(issue); return; }
    setPending(file); setPreview(URL.createObjectURL(file)); void send(file);
  };
  return (
    <div className="rounded-2xl bg-canvas p-5"><p className="text-sm font-medium text-ink">Banner picture (optional)</p><p className="mt-1 text-xs text-ink-soft">JPEG, PNG or WebP, up to 5 MB. Everyone can see it once the job is published.</p>
      {(preview || saved) && <img src={preview || saved} alt="Banner preview" className="mt-4 h-40 w-full rounded-xl object-cover" />}
      <div className="mt-4 flex flex-wrap items-center gap-2.5"><label className={buttonVariants({ variant: "outline", className: "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand" })}>{isLoading ? "Uploading…" : saved ? "Replace banner" : "Choose banner"}
        <input type="file" className="sr-only" disabled={isLoading} accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={choose} /></label>
        {saved && !pending && <Button type="button" variant="ghost" onClick={() => setValue("bannerUrl", "", { shouldDirty: true })}>Remove</Button>}
        {pending && error && <Button type="button" variant="outline" disabled={isLoading} onClick={() => void send(pending)}>Try again</Button>}</div>
      <div className="mt-2"><FieldError id="banner" message={error && `Banner not saved: ${error}`} /></div></div>
  );
}

export function StepBasics() {
  const { register, setValue, watch, formState: { errors } } = useFormContext<CreateJobFormValues>(), category = watch("category");
  return (
    <div className="space-y-6">
      <Field id="title" label="Job title" required error={errors.title?.message}><Input id="title" placeholder="Senior frontend developer" {...register("title", { required: "Enter the job title" })} {...errorProps("title", errors.title?.message)} /></Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="category" label="Category" required error={errors.category?.message}><NativeSelect id="category" value={category} {...errorProps("category", errors.category?.message)}
          onChange={(event) => { setValue("category", event.target.value, { shouldValidate: true, shouldDirty: true }); setValue("subcategory", ""); }}><option value="">Choose a category</option>{jobCategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</NativeSelect></Field>
        <Field id="subcategory" label="Specialty" required error={errors.subcategory?.message}><NativeSelect id="subcategory" value={watch("subcategory")} disabled={!category} {...errorProps("subcategory", errors.subcategory?.message)}
          onChange={(event) => setValue("subcategory", event.target.value, { shouldValidate: true, shouldDirty: true })}><option value="">{category ? "Choose a specialty" : "Choose a category first"}</option>{jobCategories.find((item) => item.id === category)?.subcategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</NativeSelect></Field>
        <Choice name="type" label="Job type" options={TYPES} /><Choice name="locationType" label="Where people work" options={PLACES} />
        <Field id="location" label="City or region" required error={errors.location?.message}><Input id="location" placeholder="Dhaka" {...register("location", { required: "Enter where the job is" })} {...errorProps("location", errors.location?.message)} /></Field>
        <Field id="country" label="Country" hint="Google Jobs needs a country to show this job. For remote work, choose where people must live."><NativeSelect id="country" {...register("country")}><option value="">Not given</option>{COUNTRIES.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}</NativeSelect></Field>
      </div>
    </div>
  );
}

export function StepDetails() {
  const { register, formState: { errors } } = useFormContext<CreateJobFormValues>();
  return (
    <div className="space-y-6">
      <Field id="description" label="About the job" required error={errors.description?.message}><Textarea id="description" rows={10} placeholder="What the person will do, who they work with and what success looks like." {...register("description", { required: "Describe the job" })} {...errorProps("description", errors.description?.message)} /></Field>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <Field id="salaryMin" label="Pay from" required error={errors.salaryMin?.message}><Input id="salaryMin" type="number" min={0} placeholder="60000" {...register("salaryMin", { required: "Enter the lowest pay" })} {...errorProps("salaryMin", errors.salaryMin?.message)} /></Field>
        <Field id="salaryMax" label="Pay to" required error={errors.salaryMax?.message}><Input id="salaryMax" type="number" min={0} placeholder="80000" {...register("salaryMax", { required: "Enter the highest pay" })} {...errorProps("salaryMax", errors.salaryMax?.message)} /></Field>
        <Field id="salaryCurrency" label="Currency" error={errors.salaryCurrency?.message}><Input id="salaryCurrency" list="salary-currencies" maxLength={3} className="uppercase" {...register("salaryCurrency", { setValueAs: (value: string) => (value || "USD").trim().toUpperCase(), pattern: { value: /^[A-Za-z]{3}$/, message: "Use a 3 letter code such as USD" } })} {...errorProps("salaryCurrency", errors.salaryCurrency?.message)} />
          <datalist id="salary-currencies">{["USD", "EUR", "GBP", "BDT", "INR", "AED", "CAD", "AUD"].map((code) => <option key={code} value={code} />)}</datalist></Field>
        <Choice name="salaryPeriod" label="Paid" options={PERIODS} />
      </div>
      <div className="grid gap-6 sm:grid-cols-3">
        <Choice name="experienceLevel" label="Experience" options={LEVELS} />
        <Field id="positions" label="Open positions" required error={errors.positions?.message}><Input id="positions" type="number" min={1} {...register("positions", { required: "Enter how many people you need", min: { value: 1, message: "Enter 1 or more" } })} {...errorProps("positions", errors.positions?.message)} /></Field>
        <Field id="applicationDeadline" label="Last day to apply" required hint="Closes at 11:59 PM, your time." error={errors.applicationDeadline?.message}><Input id="applicationDeadline" type="date" {...register("applicationDeadline", { required: "Choose the last day to apply" })} {...errorProps("applicationDeadline", errors.applicationDeadline?.message)} /></Field>
      </div>
    </div>
  );
}

export function StepRequirements() {
  const { formState: { errors }, setValue, clearErrors } = useFormContext<CreateJobFormValues>(), questions = useWatch<CreateJobFormValues, "screeningQuestions">({ name: "screeningQuestions" });
  return (
    <div className="space-y-8"><SkillOptions />
      <div className="grid gap-8 lg:grid-cols-2">
        <ListField name="skills" label="Skills" required placeholder="React, TypeScript" /><ListField name="requirements" label="What people need" required placeholder="Three years with React" />
        <ListField name="responsibilities" label="What they will do" placeholder="Lead the checkout team" /><ListField name="benefits" label="What you offer" placeholder="Health insurance" /></div>
      <ScreeningQuestionsEditor value={questions || []} error={errors.screeningQuestions?.message} onChange={(next) => { setValue("screeningQuestions", next, { shouldDirty: true }); clearErrors("screeningQuestions"); }} />
    </div>
  );
}

const Part = ({ title, children }: { title: string; children: ReactNode }) => <section><h3 className="mb-2 font-semibold text-ink">{title}</h3>{children}</section>;
const Lines = ({ items }: { items?: string[] }) => items?.length ? <ul className="space-y-1.5 text-sm leading-6 text-ink-soft">{items.map((item) => <li key={item} className="flex gap-2.5"><Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-brand" /><span className="min-w-0 wrap-break-word">{item}</span></li>)}</ul> : <p className="text-sm text-ink-soft">Not given</p>;
/** The job as people will read it. Only drawn while it is open. */
export function StepReview() {
  const job = useWatch<CreateJobFormValues>() as CreateJobFormValues, category = jobCategories.find((item) => item.id === job.category);
  return (
    <div className="space-y-8">
      {job.bannerUrl && <img src={job.bannerUrl} alt="Job banner" className="h-44 w-full rounded-2xl object-cover" />}
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><h2 className="text-2xl font-semibold tracking-tight wrap-break-word text-ink">{job.title || "Untitled job"}</h2>
        <p className="mt-1 text-ink-soft">{[category?.name || job.category, category?.subcategories.find((item) => item.id === job.subcategory)?.name || job.subcategory].filter(Boolean).join(", ")}</p>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft"><Fact icon={MapPin}>{job.location}{job.country ? `, ${countryName(job.country)}` : ""}</Fact><Fact icon={Users}>{job.positions} open {Number(job.positions) === 1 ? "position" : "positions"}</Fact>
          <Fact icon={CalendarDays}>Apply until {job.applicationDeadline ? new Date(`${job.applicationDeadline}T00:00`).toLocaleDateString() : "not given"}</Fact></ul></div>
        <p className="text-xl font-semibold text-ink">{formatJobSalary(Number(job.salaryMin || 0), Number(job.salaryMax || 0), job.salaryPeriod, false, job.salaryCurrency)}</p></div>
      <div className="flex flex-wrap gap-2">{[job.type, job.locationType, job.experienceLevel].filter(Boolean).map((item) => <Badge key={item} variant="secondary">{jobWord(item)}</Badge>)}{job.skills?.map((item) => <Badge key={item} variant="brand">{item}</Badge>)}</div>
      <Part title="About the job"><p className="text-sm leading-7 whitespace-pre-wrap wrap-break-word text-ink-soft">{job.description}</p></Part>
      <div className="grid gap-8 lg:grid-cols-2"><Part title="What people need"><Lines items={job.requirements} /></Part><Part title="What they will do"><Lines items={job.responsibilities} /></Part><Part title="What you offer"><Lines items={job.benefits} /></Part>
        <Part title="Questions for applicants"><Lines items={job.screeningQuestions?.map((row) => `${row.question}${row.knockout ? " (must have)" : ""}`)} /></Part></div>
    </div>
  );
}

const STEPS = ["Basics", "Details", "Requirements", "Review"];
export function StepList({ current }: { current: number }) {
  return (
    <ol className="grid grid-cols-4 gap-2 sm:gap-3">{STEPS.map((title, index) => { const at = index + 1, done = at < current; return (
      <li key={title} aria-current={at === current ? "step" : undefined}><span className={cn("block h-1.5 rounded-full transition-colors duration-500", at <= current ? "bg-brand" : "bg-gray-200")} />
        <span className={cn("mt-2 flex items-center gap-1.5 text-sm font-medium", at === current ? "text-ink" : "text-ink-soft")}>{done && <Check aria-hidden="true" className="size-4 text-brand max-sm:hidden" />}<span className={cn(at !== current && "max-sm:sr-only")}>{title}</span>{done && <span className="sr-only"> done</span>}</span></li>); })}</ol>
  );
}
