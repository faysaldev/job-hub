"use client";

import { useState, useEffect } from "react";
import { useForm, type RegisterOptions } from "react-hook-form";
import { toast } from "sonner";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { DetailCard } from "@/src/components/public/DetailHeader";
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

  const onSubmit = async (data: CompanyFormValues) => {
    try {
      const payload = {
        ...data,
        website: webAddress(data.website) || "",
        companyLogo: logoUrl, // Ensure latest logo is used
      };

      if (companyResponse?.data) {
        await updateCompany(payload).unwrap();
        toast.success(pendingLogo ? "Company details saved; logo still needs uploading" : "Company profile saved");
      } else {
        await createCompany(payload).unwrap();
        toast.success(pendingLogo ? "Company created; logo still needs uploading" : "Company profile created");
      }
    } catch (error: unknown) {
      const refused = Object.entries(apiFieldErrors(error)).filter(([field]) => field in data);
      refused.forEach(([field, message], index) => setError(field as keyof CompanyFormValues, { message }, { shouldFocus: index === 0 }));
      toast.error(refused.length ? "Your changes are not saved. Check the marked fields." : assetErrorMessage(error, "Failed to save company profile"));
    }
  };

  if (isFetching) return <TableLoading rows={5} />;
  const saving = isUpdating || isCreating, logo = logoPreview || logoUrl;
  const text = (name: "companyName" | "industries" | "companyLocation" | "website", label: string, placeholder: string, rules: RegisterOptions<CompanyFormValues>, more?: React.ComponentProps<"input">) => (
    <Field id={name} label={label} error={errors[name]?.message}><Input id={name} placeholder={placeholder} {...more} {...register(name, rules as never)} {...errorProps(name, errors[name]?.message)} /></Field>);

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit, () => { toast.error("Your changes are not saved. Check the marked fields."); })}>
      <DetailCard title="About your company"><div className="space-y-6">
        <div className="flex flex-wrap items-center gap-5"><CompanyLogo key={logo} name={watch("companyName") || "Company"} src={logo || undefined} className="size-20" />
          <div><p className="text-sm font-medium text-ink">Logo</p><p className="mt-0.5 text-xs text-ink-soft">JPEG, PNG or WebP, up to 5 MB</p>
            <div className="mt-2.5 flex flex-wrap gap-2.5"><label className={buttonVariants({ variant: "outline", size: "sm", className: "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand" })}>{isUploading ? "Uploading…" : logo ? "Change logo" : "Add logo"}
              <input id="logo-upload" type="file" className="sr-only" disabled={isUploading} accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={handleLogoUpload} /></label>
              {pendingLogo && logoError && <Button type="button" size="sm" variant="outline" disabled={isUploading} onClick={() => void uploadLogo(pendingLogo)}>Try again</Button>}</div>
            <div className="mt-2"><FieldError id="logo" message={logoError && `Logo not saved: ${logoError}`} /></div></div></div>
        <div className="grid gap-5 sm:grid-cols-2">
          {text("companyName", "Company name", "Northwind Labs", { validate: (value) => !!String(value).trim() || "Enter your company's name", maxLength: { value: 140, message: "Use 140 characters or fewer" } })}
          {text("industries", "Industry", "Information technology", { validate: (value) => !!String(value).trim() || "Enter your industry, such as Healthcare" }, { list: "company-industries" })}
          <datalist id="company-industries">{INDUSTRIES.map((name) => <option key={name} value={name} />)}</datalist>
          <Field id="companySize" label="People"><NativeSelect id="companySize" {...register("companySize")}>{["1-10", "11-50", "51-200", "201-500", "501-1000"].map((size) => <option key={size} value={size}>{size.replace("-", " to ")}</option>)}<option value="1000+">More than 1000</option></NativeSelect></Field>
          {text("companyLocation", "Location", "Dhaka, Bangladesh", { validate: (value) => !!String(value).trim() || "Enter a city and country" })}
        </div>
        {text("website", "Website", "https://example.com", { validate: (value) => webAddress(String(value)) !== null || "Enter a web address, such as https://example.com" })}
        <Field id="description" label="What your company does" error={errors.description?.message} hint={`${watch("description").length} of ${COMPANY_ABOUT_MAX} characters`}><Textarea id="description" rows={7} placeholder="What you make, for whom, and what working with you is like." {...register("description", { validate: (value) => !!value.trim() || "Tell candidates what your company does", maxLength: { value: COMPANY_ABOUT_MAX, message: `Use ${COMPANY_ABOUT_MAX} characters or fewer` } })} {...errorProps("description", errors.description?.message)} /></Field>
        <Button type="submit" loading={saving} disabled={isUploading || (!isDirty && !pendingLogo)}>Save changes</Button>
      </div></DetailCard>
    </form>
  );
};

export default CompanyProfile;
