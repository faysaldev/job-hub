"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { BadgeCheck, Eye } from "lucide-react";
import { useForm, type RegisterOptions } from "react-hook-form";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns, Meter, Panel, Ticks, textLink } from "@/src/components/public/blocks";
import StartupFields from "@/src/components/reviews/StartupForm";
import { Badge } from "@/src/components/ui/badge";
import { Notice } from "@/src/components/ui/notice";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import {
  useGetCompanyQuery,
  useUpdateCompanyMutation,
  useCreateCompanyMutation,
} from "@/src/redux/features/company/companyApi";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import { assetErrorMessage, validateAssetFile } from "@/src/lib/assetUpload";
import { apiFieldErrors } from "@/src/lib/apiErrors";
import { startupFromForm } from "@/src/lib/companyInsights";
import { useGetTeamQuery } from "@/src/redux/features/hiring/hiringApi";
import { COMPANY_ABOUT_MAX, INDUSTRIES, webAddress } from "@/src/lib/profileRules";
import FieldError, { errorProps } from "@/src/components/feedback/FieldError";

type CompanyFormValues = {
  companyLogo: string;
  companyName: string;
  industries: string;
  companySize: string;
  companyLocation: string;
  website: string;
  description: string;
};

const CompanyProfile = () => {
  const { data: companyResponse, isLoading: isFetching } = useGetCompanyQuery();
  const [updateCompany, { isLoading: isUpdating }] = useUpdateCompanyMutation();
  const [createCompany, { isLoading: isCreating }] = useCreateCompanyMutation();
  const [uploadFile, { isLoading: isUploading }] = useUploadFileMutation();

  const { data: team } = useGetTeamQuery(), role = team?.data.workspace?.teamRole;
  const [startupTouched, setStartupTouched] = useState(false), [startupErrors, setStartupErrors] = useState<Record<string, string>>({});
  const [logoUrl, setLogoUrl] = useState<string>("");
  const [logoPreview, setLogoPreview] = useState<string>("");
  const [pendingLogo, setPendingLogo] = useState<File | null>(null);
  const [logoError, setLogoError] = useState<string>("");
  useEffect(() => () => { if (logoPreview) URL.revokeObjectURL(logoPreview); }, [logoPreview]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { isDirty, errors },
  } = useForm<CompanyFormValues>({
    defaultValues: {
      companyLogo: "",
      companyName: "",
      industries: "",
      companySize: "1-10",
      companyLocation: "",
      website: "",
      description: "",
    },
  });

  useEffect(() => {
    if (companyResponse?.data) {
      const data = companyResponse.data;
      const formattedData = {
        companyLogo: data.companyLogo || "",
        companyName: data.companyName || "",
        industries: data.industries || "",
        companySize: data.companySize || "1-10",
        companyLocation: data.companyLocation || "",
        website: data.website || "",
        description: data.description || "",
      };
      reset(formattedData);
      setLogoUrl(data.companyLogo || "");
    }
  }, [companyResponse, reset]);

  const uploadLogo = async (file: File) => {
    try {
      const response = await uploadFile({ file, kind: "company-logo" }).unwrap();
      if (!response.data.url) throw new Error("Storage did not return a logo URL");
      setLogoUrl(response.data.url);
      setValue("companyLogo", response.data.url, { shouldDirty: true });
      setPendingLogo(null);
      setLogoPreview("");
      setLogoError("");
      toast.success("Logo added. Save your changes to show it.");
    } catch (error: unknown) {
      const reason = assetErrorMessage(error, "Logo upload failed. Try again.");
      setLogoError(reason);
      toast.error(reason);
    }
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const issue = validateAssetFile(file, "company-logo");
    if (issue) { setLogoError(issue); toast.error(issue); return; }
    setLogoError("");
    setPendingLogo(file);
    setLogoPreview(URL.createObjectURL(file));
    void uploadLogo(file);
  };

  const onSubmit = async (data: CompanyFormValues, event?: React.BaseSyntheticEvent) => {
    const form = event?.target as HTMLFormElement | undefined;
    if (startupTouched && form && !form.reportValidity()) return;
    setStartupErrors({});
    try {
      const startup = form && startupFromForm(Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, String(value)])));
      const payload = {
        ...data,
        website: webAddress(data.website) || "",
        companyLogo: logoUrl, // Ensure latest logo is used
        ...(startupTouched && startup ? { startup: Object.keys(startup).length ? startup : null } : {}),
      };

      if (companyResponse?.data) {
        await updateCompany(payload).unwrap();
        toast.success(pendingLogo ? "Company details saved; logo still needs uploading" : "Company profile saved");
      } else {
        await createCompany(payload).unwrap();
        toast.success(pendingLogo ? "Company created; logo still needs uploading" : "Company profile created");
      }
      setStartupTouched(false);
    } catch (error: unknown) {
      const startupRefused = Object.fromEntries(Object.entries(apiFieldErrors(error)).filter(([field]) => field.startsWith("startup.")).map(([field, message]) => [field.slice(8), message]));
      setStartupErrors(startupRefused);
      const refused = Object.entries(apiFieldErrors(error)).filter(([field]) => field in data);
      refused.forEach(([field, message], index) => setError(field as keyof CompanyFormValues, { message }, { shouldFocus: index === 0 }));
      toast.error(refused.length || Object.keys(startupRefused).length ? "Your changes are not saved. Check the marked fields." : assetErrorMessage(error, "Failed to save company profile"));
    }
  };

  if (isFetching) return <TableLoading rows={5} />;
  const saving = isUpdating || isCreating, logo = logoPreview || logoUrl;
  const text = (name: "companyName" | "industries" | "companyLocation" | "website", label: string, placeholder: string, rules: RegisterOptions<CompanyFormValues>, more?: React.ComponentProps<"input">) => (
    <Field id={name} label={label} error={errors[name]?.message}><Input id={name} placeholder={placeholder} {...more} {...register(name, rules as never)} {...errorProps(name, errors[name]?.message)} /></Field>);

  const company = companyResponse?.data, readOnly = !!role && !["owner", "admin"].includes(role), now = watch(), verified = company?.verification;
  const parts: Array<[string, string, boolean]> = [["Logo", "Add your logo", !!logo], ["Description", "Say what your company does", now.description.trim().length >= 60], ["Industry and size", "Add your industry", !!now.industries.trim()],
    ["Place", "Add your place", !!now.companyLocation.trim()], ["Website", "Add your website", !!now.website.trim()]];
  const strength = parts.filter(([, , done]) => done).length * 20;

  return (
    <form noValidate className="flex flex-col gap-6" onSubmit={handleSubmit(onSubmit, () => { toast.error("Your changes are not saved. Check the marked fields."); })}>
      <PageHeader title="Company profile" action={<>{company && <Button asChild variant="outline"><Link href={`/company/${company._id}`}><Eye />See public page</Link></Button>}{!readOnly && <Button type="submit" loading={saving} disabled={isUploading || (!!company && !isDirty && !pendingLogo && !startupTouched)}>{company ? "Save changes" : "Create company"}</Button>}</>}>What people read about you before they apply.</PageHeader>
      {readOnly && <Notice>Only the owner or an admin of your company can change this page.</Notice>}
      <Columns className="lg:grid-cols-[minmax(0,1fr)_300px]" main={<fieldset disabled={readOnly} className="flex min-w-0 flex-col gap-6">
        <Panel title="About your company" className="gap-5">
          <div className="space-y-2"><div className="flex flex-wrap items-center gap-4"><CompanyLogo key={logo} name={now.companyName || "Company"} src={logo || undefined} className="size-19" />
            <label className={buttonVariants({ variant: "outline", className: "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand" })}>{isUploading ? "Uploading…" : logo ? "Change logo" : "Add logo"}
              <input id="logo-upload" type="file" className="sr-only" disabled={isUploading} accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={handleLogoUpload} /></label>
            {pendingLogo && logoError && <Button type="button" variant="outline" disabled={isUploading} onClick={() => void uploadLogo(pendingLogo)}>Try again</Button>}<p className="text-note text-ink-soft">JPEG, PNG or WebP, up to 5 MB</p></div>
            <FieldError id="logo" message={logoError && `Logo not saved: ${logoError}`} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            {text("companyName", "Company name", "Nimbus Labs", { validate: (value) => !!String(value).trim() || "Enter your company's name", maxLength: { value: 140, message: "Use 140 characters or fewer" } })}
            {text("industries", "Industry", "Information technology", { validate: (value) => !!String(value).trim() || "Enter your industry, such as Healthcare" }, { list: "company-industries" })}
            <datalist id="company-industries">{INDUSTRIES.map((name) => <option key={name} value={name} />)}</datalist>
            <Field id="companySize" label="People"><NativeSelect id="companySize" {...register("companySize")}>{["1-10", "11-50", "51-200", "201-500", "501-1000"].map((size) => <option key={size} value={size}>{size.replace("-", " to ")}</option>)}<option value="1000+">More than 1000</option></NativeSelect></Field>
            {text("companyLocation", "Place", "Dhaka, Bangladesh", { validate: (value) => !!String(value).trim() || "Enter a city and country" })}
          </div>
          {text("website", "Website", "https://example.com", { validate: (value) => webAddress(String(value)) !== null || "Enter a web address, such as https://example.com" })}
          <Field id="description" label="What your company does" error={errors.description?.message} hint={`${now.description.length} of ${COMPANY_ABOUT_MAX.toLocaleString("en-US")} characters`}><Textarea id="description" rows={5} placeholder="What you make, for whom, and what working with you is like." {...register("description", { validate: (value) => !!value.trim() || "Say what your company does", maxLength: { value: COMPANY_ABOUT_MAX, message: `Use ${COMPANY_ABOUT_MAX} characters or fewer` } })} {...errorProps("description", errors.description?.message)} /></Field>
        </Panel>
        <div onChange={() => setStartupTouched(true)}><StartupFields key={JSON.stringify(company?.startup ?? null)} startup={company?.startup} errors={startupErrors} /></div>
      </fieldset>} side={<>
        <Panel title="Page strength" action={<span className="text-field font-bold text-ink">{strength}%</span>}><Meter label="Page strength" value={strength} max={101} /><Ticks items={parts.filter(([, , done]) => done).map(([name]) => name)} />
          {parts.filter(([, , done]) => !done).map(([name, todo]) => <p key={name} className="text-sm font-bold text-brand-700">{todo}</p>)}</Panel>
        {company && <Panel title={verified?.status === "verified" ? "Verified" : "Company check"} action={verified?.status === "verified" ? <Badge variant="brand"><BadgeCheck />{verified.reviewedAt ? `Since ${new Date(verified.reviewedAt).toLocaleDateString("en-GB", { month: "long" })}` : "Verified"}</Badge> : <Badge variant="secondary">{verified?.status === "pending" ? "We are checking" : "Not checked yet"}</Badge>}>
          <p className="text-sm leading-relaxed text-ink-soft">{verified?.status === "verified" ? "People see the badge next to your name. A new name or website needs a new check." : verified?.status === "pending" ? "Our staff look at your company. We tell you when it is done." : <>Checked companies get a badge next to their name. <Link href="/recruiter/team" className={textLink}>Ask for a check</Link></>}</p></Panel>}
      </>} />
    </form>
  );
};

export default CompanyProfile;
