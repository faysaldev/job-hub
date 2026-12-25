"use client";
import { memo, useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { House, Layers, MapPin, Plus } from "lucide-react";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import FieldError, { errorProps } from "@/src/components/feedback/FieldError";
import SalaryRange, { payScale } from "@/src/components/matching/SalaryRange";
import { Facts, Panel, Rows, Tags, Ticks, Who, textLink } from "@/src/components/public/blocks";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Notice } from "@/src/components/ui/notice";
import { Textarea } from "@/src/components/ui/textarea";
import { assetErrorMessage, validateAssetFile } from "@/src/lib/assetUpload";
import { COUNTRIES } from "@/src/lib/countries";
import { jobCategories } from "@/src/lib/jobCategories";
import { jobPay, jobWord } from "@/src/lib/jobPresentation";
import { yearlyPay } from "@/src/lib/match";
import type { ScreeningQuestion } from "@/src/lib/screening";
import { counted } from "@/src/lib/stages";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import { useGetHeaderStatsQuery } from "@/src/redux/features/generals/generalsApi";
import { useGetWorkspaceJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import { useGetSalaryInsightsQuery } from "@/src/redux/features/matching/matchingApi";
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

/** Typed lists hold every line as it stands, so empty ones are taken out before anything is stored. */
export const filledLines = (items: string[] = []) => [...new Map(items.map((item) => item.trim()).filter(Boolean).map((item) => [item.toLowerCase(), item])).values()];
type ListName = "requirements" | "responsibilities" | "skills";
/** Several things in one field: a line for each, or commas between skills. */
const ListField = memo(({ name, label, hint, placeholder, required }: { name: ListName; label: string; hint?: string; placeholder: string; required?: boolean }) => {
  const { setValue, formState: { errors } } = useFormContext<CreateJobFormValues>();
  const items = (useWatch({ name }) as string[]) || [], problem = errors[name]?.message as string | undefined;
  const split = (text: string) => name === "skills" ? text.split(/[,\n]+/) : text.split("\n");
  const [typed, setTyped] = useState("");
  // What is typed stays as it is, until the list is changed from outside by a template or a kept draft.
  const same = filledLines(split(typed)).join("\n") === filledLines(items).join("\n"), text = same ? typed : items.join(name === "skills" ? ", " : "\n");
  const control = { id: `list-${name}`, placeholder, value: text, ...errorProps(`list-${name}`, problem), onChange: (event: { target: { value: string } }) => { setTyped(event.target.value); setValue(name, split(event.target.value), { shouldDirty: true, shouldValidate: !!problem }); } };
  return <Field id={`list-${name}`} label={label} hint={hint} error={problem} required={required}>{name === "skills" ? <Input autoComplete="off" {...control} /> : <Textarea rows={4} {...control} />}</Field>;
});
ListField.displayName = "ListField";

const BENEFITS = ["Health insurance", "Extra leave", "Laptop", "Learning budget"];
function Benefits() {
  const { setValue } = useFormContext<CreateJobFormValues>(), chosen = useWatch<CreateJobFormValues, "benefits">({ name: "benefits" }) || [], [other, setOther] = useState("");
  const known = (item: string) => chosen.some((row) => row.toLowerCase() === item.toLowerCase());
  const change = (next: string[]) => setValue("benefits", next, { shouldDirty: true });
  const add = () => { const text = other.trim(); if (text && !known(text)) change([...chosen, text]); setOther(""); };
  const shown = [...BENEFITS, ...chosen.filter((item) => !BENEFITS.some((usual) => usual.toLowerCase() === item.toLowerCase()))];
  return <fieldset><legend className="pb-2 text-sm font-bold text-ink">Benefits</legend>
    <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">{shown.map((item) => <label key={item} className="flex min-h-8 cursor-pointer items-start gap-2.5 py-1 text-field font-medium text-ink"><Checkbox className="mt-0.5" checked={known(item)} onCheckedChange={(on) => change(on === true ? [...chosen, item] : chosen.filter((row) => row.toLowerCase() !== item.toLowerCase()))} /><span className="min-w-0 wrap-break-word">{item}</span></label>)}</div>
    <div className="mt-2 flex max-w-sm gap-2.5"><Input aria-label="Another benefit" placeholder="Something else" maxLength={120} value={other} onChange={(event) => setOther(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }} /><Button type="button" variant="outline" onClick={add}><Plus />Add</Button></div></fieldset>;
}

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
  return <div className="space-y-1.5"><p className="text-sm font-bold text-ink">Banner picture</p>
    {(preview || saved) && <img src={preview || saved} alt="Banner preview" className="h-28 w-full rounded-xl object-cover" />}
    <div className="flex flex-wrap items-center gap-2.5"><label className={buttonVariants({ variant: "outline", className: "cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand" })}>{isLoading ? "Uploading…" : saved ? "Change picture" : "Choose a picture"}
      <input type="file" className="sr-only" disabled={isLoading} accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={choose} /></label>
      {saved && !pending && <Button type="button" variant="ghost" onClick={() => setValue("bannerUrl", "", { shouldDirty: true })}>Remove</Button>}
      {pending && error && <Button type="button" variant="outline" disabled={isLoading} onClick={() => void send(pending)}>Try again</Button>}</div>
    {!error && <p className="text-note text-ink-soft">Not needed. JPEG, PNG or WebP, up to 5 MB.</p>}<FieldError id="banner" message={error && `Banner not saved: ${error}`} /></div>;
}

const FOR = { hourly: "an hour", daily: "a day", weekly: "a week", monthly: "a month", yearly: "a year" } as Record<string, string>;
const currencyName = (code: string) => { try { return new Intl.DisplayNames(["en"], { type: "currency" }).of(code.toUpperCase()) || code; } catch { return code; } };
const inCurrency = (code: string) => code.toUpperCase() === "USD" ? "US dollars" : /^[a-z]{3}$/i.test(code) ? currencyName(code) : "your currency";

export function StepBasics() {
  const { register, setValue, watch, formState: { errors } } = useFormContext<CreateJobFormValues>(), category = watch("category");
  return <Panel title="The job in short" className="gap-5">
    <Field id="title" label="Job title" error={errors.title?.message}><Input id="title" placeholder="Senior frontend developer" {...register("title", { required: "Enter the job title" })} {...errorProps("title", errors.title?.message)} /></Field>
    <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
      <Field id="category" label="Category" error={errors.category?.message}><NativeSelect id="category" value={category} {...errorProps("category", errors.category?.message)}
        onChange={(event) => { setValue("category", event.target.value, { shouldValidate: true, shouldDirty: true }); setValue("subcategory", ""); }}><option value="">Choose a category</option>{jobCategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</NativeSelect></Field>
      <Field id="subcategory" label="Specialty" error={errors.subcategory?.message}><NativeSelect id="subcategory" value={watch("subcategory")} disabled={!category} {...errorProps("subcategory", errors.subcategory?.message)}
        onChange={(event) => setValue("subcategory", event.target.value, { shouldValidate: true, shouldDirty: true })}><option value="">{category ? "Choose a specialty" : "Choose a category first"}</option>{jobCategories.find((item) => item.id === category)?.subcategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</NativeSelect></Field>
      <Choice name="type" label="Job type" options={TYPES} /><Choice name="locationType" label="Workplace" options={PLACES} />
      <Field id="location" label="City or region" error={errors.location?.message}><Input id="location" placeholder="Dhaka" {...register("location", { required: "Enter where the job is" })} {...errorProps("location", errors.location?.message)} /></Field>
      <Field id="country" label="Country"><NativeSelect id="country" {...register("country")}><option value="">Not given</option>{COUNTRIES.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}</NativeSelect></Field>
    </div>
    <fieldset><legend className="pb-2 text-sm font-bold text-ink">Pay for {FOR[watch("salaryPeriod")]}, in {inCurrency(watch("salaryCurrency"))}</legend>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field id="salaryMin" label="From" error={errors.salaryMin?.message}><Input id="salaryMin" type="number" min={0} step="any" placeholder="62000" {...register("salaryMin", { required: "Enter the lowest pay" })} {...errorProps("salaryMin", errors.salaryMin?.message)} /></Field>
        <Field id="salaryMax" label="To" error={errors.salaryMax?.message}><Input id="salaryMax" type="number" min={0} step="any" placeholder="84000" {...register("salaryMax", { required: "Enter the highest pay" })} {...errorProps("salaryMax", errors.salaryMax?.message)} /></Field>
        <Choice name="salaryPeriod" label="Paid" options={PERIODS} />
        <Field id="salaryCurrency" label="Currency" error={errors.salaryCurrency?.message}><Input id="salaryCurrency" list="salary-currencies" maxLength={3} className="uppercase" {...register("salaryCurrency", { setValueAs: (value: string) => (value || "USD").trim().toUpperCase(), pattern: { value: /^[A-Za-z]{3}$/, message: "Use a 3 letter code such as USD" } })} {...errorProps("salaryCurrency", errors.salaryCurrency?.message)} />
          <datalist id="salary-currencies">{["USD", "EUR", "GBP", "BDT", "INR", "AED", "CAD", "AUD"].map((code) => <option key={code} value={code} />)}</datalist></Field></div></fieldset>
  </Panel>;
}
/** What the same kind of job pays elsewhere, and where this range stands. */
export function SimilarPay() {
  const [category, subcategory, currency = "USD", min, max, period] = useWatch<CreateJobFormValues, ["category", "subcategory", "salaryCurrency", "salaryMin", "salaryMax", "salaryPeriod"]>({ name: ["category", "subcategory", "salaryCurrency", "salaryMin", "salaryMax", "salaryPeriod"] });
  const code = currency.trim().toUpperCase(), ready = !!category && /^[A-Z]{3}$/.test(code);
  const { data } = useGetSalaryInsightsQuery({ currency: code, category, ...(subcategory ? { subcategory } : {}) }, { skip: !ready });
  const pay = ready ? data?.overall : null, yours = yearlyPay(Number(min), Number(max), period), off = pay && yours ? (yours - pay.median) / pay.median : null;
  return <><Panel title="Pay for similar jobs" note={pay ? `${counted(pay.jobs, "post")} in the last 12 months` : undefined}>{pay && pay.low < pay.high ? <><SalaryRange pay={pay} currency={code} {...payScale([pay])} />
      {off !== null && <p className="text-sm leading-relaxed text-ink-soft">{Math.abs(off) < .03 ? "Your range sits in the middle." : `Your range sits ${Math.abs(off) < .15 ? "a little " : ""}${off > 0 ? "above" : "below"} the middle.`}</p>}</>
      : <p className="text-sm leading-relaxed text-ink-soft">{ready ? "There are not enough posts of this kind yet to compare." : "Choose a category to see what others pay."}</p>}</Panel>
    <Notice>Every job needs a pay range before it can go online.</Notice></>;
}

export function StepDescription() {
  const { register, formState: { errors } } = useFormContext<CreateJobFormValues>();
  return <Panel title="What the work is" className="gap-5">
    <Field id="description" label="About the job" error={errors.description?.message}><Textarea id="description" rows={6} placeholder="What the person will build or run, and for whom." {...register("description", { required: "Describe the job" })} {...errorProps("description", errors.description?.message)} /></Field>
    <ListField name="responsibilities" label="What the person will do" hint="One line for each point" placeholder="Lead the work on the booking calendar" />
    <ListField name="requirements" label="What you look for" hint="One line for each point" placeholder="Four years with React and TypeScript" />
    <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2"><Choice name="experienceLevel" label="Level" options={LEVELS} />
      <Field id="positions" label="People you need" error={errors.positions?.message}><Input id="positions" type="number" min={1} {...register("positions", { required: "Enter how many people you need", min: { value: 1, message: "Enter 1 or more" } })} {...errorProps("positions", errors.positions?.message)} /></Field></div>
    <ListField name="skills" label="Skills" hint="Used to find people who fit" placeholder="React, TypeScript, Testing" />
    <Benefits />
  </Panel>;
}
export const WritingTips = () => <Panel title="Write it so people apply"><Ticks items={["Say what the first months look like", "Name the size of the team", "Keep the list of needs under six"]} /></Panel>;

export function StepQuestions() {
  const { formState: { errors }, setValue, clearErrors } = useFormContext<CreateJobFormValues>(), questions = useWatch<CreateJobFormValues, "screeningQuestions">({ name: "screeningQuestions" });
  return <ScreeningQuestionsEditor value={questions || []} error={errors.screeningQuestions?.message} onChange={(next) => { setValue("screeningQuestions", next, { shouldDirty: true }); clearErrors("screeningQuestions"); }} />;
}
export const AnswerHelp = () => <Panel title="What happens with answers"><p className="text-sm leading-relaxed text-ink-soft">Answers that do not fit are marked for you. Nobody is turned down on their own.</p></Panel>;

/** The job in a few lines, each with the way back to its step. Only drawn while it is open. */
export function CheckEverything({ onStep }: { onStep: (step: number) => void }) {
  const job = useWatch<CreateJobFormValues>() as CreateJobFormValues, questions = (job.screeningQuestions || []).filter((row) => row.question.trim()), needed = questions.filter((row) => row.required || row.knockout).length;
  const points = filledLines(job.requirements).length + filledLines(job.responsibilities).length, benefits = filledLines(job.benefits).length;
  const lines: Array<[string, string, number]> = [
    ["The job in short", [job.title || "No title yet", jobWord(job.type).toLowerCase(), jobWord(job.locationType).toLowerCase(), job.location].filter(Boolean).join(", "), 1],
    ["Pay", jobPay({ salaryMin: Number(job.salaryMin || 0), salaryMax: Number(job.salaryMax || 0), salaryPeriod: job.salaryPeriod, salaryCurrency: job.salaryCurrency }) || "No pay yet", 1],
    ["Description", [job.description?.trim() ? "Text" : "No text yet", counted(points, "point"), counted(filledLines(job.skills).length, "skill"), counted(benefits, "benefit")].join(", "), 2],
    ["Questions", !questions.length ? "None" : `${counted(questions.length, "question")}, ${needed === questions.length ? "all needed" : needed ? `${needed} needed` : "none needed"}`, 3]];
  return <Panel title="Check everything" className="gap-1"><Rows>{lines.map(([title, text, step]) => <li key={title} className="flex items-center justify-between gap-4"><div className="min-w-0 space-y-0.5"><p className="text-field leading-snug font-bold text-ink">{title}</p><p className="text-note wrap-break-word text-ink-soft">{text}</p></div>
    <button type="button" onClick={() => onStep(step)} className={`min-h-11 shrink-0 cursor-pointer text-sm ${textLink}`}>Change<span className="sr-only"> {title.toLowerCase()}</span></button></li>)}</Rows></Panel>;
}
export function LastDay() {
  const { register, formState: { errors } } = useFormContext<CreateJobFormValues>();
  return <Field id="applicationDeadline" label="Last day to apply" hint="Open until 23:59, your time." error={errors.applicationDeadline?.message}><Input id="applicationDeadline" type="date" {...register("applicationDeadline", { required: "Choose the last day to apply" })} {...errorProps("applicationDeadline", errors.applicationDeadline?.message)} /></Field>;
}
export function ListPreview({ online }: { online: boolean }) {
  const job = useWatch<CreateJobFormValues>() as CreateJobFormValues, { data: stats } = useGetHeaderStatsQuery(), { data: jobs } = useGetWorkspaceJobsQuery({ limit: 1 }), company = stats?.menu?.company, plan = jobs?.data.overview;
  const left = plan ? plan.quotaLimit - plan.quotaUsed : 0;
  return <><Panel title="How it looks in the list"><Who small picture={<CompanyLogo name={company?.name || "Company"} src={company?.logo} className="size-10.5" />} name={company?.name || "Your company"} note="Posted today" />
      <p className="text-lg leading-snug font-bold tracking-[-.015em] wrap-break-word text-ink">{job.title || "Untitled job"}</p><Facts items={[[MapPin, job.location], [House, jobWord(job.locationType)]]} /><Tags items={filledLines(job.skills)} max={4} />
      <p className="text-field font-bold text-ink">{jobPay({ salaryMin: Number(job.salaryMin || 0), salaryMax: Number(job.salaryMax || 0), salaryPeriod: job.salaryPeriod, salaryCurrency: job.salaryCurrency })}</p></Panel>
    {plan && !online && <Notice icon={Layers} tone={left > 0 ? "info" : "warning"}>{left > 0 ? `This uses 1 of your ${left} free ${left === 1 ? "place" : "places"} for open jobs.` : `All ${plan.quotaLimit} places for open jobs in your plan are used. Close a job first, or save this one as a draft.`}</Notice>}</>;
}
