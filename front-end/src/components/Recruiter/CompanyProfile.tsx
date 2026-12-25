"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Card } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import { toast } from "sonner";
import {
  Upload,
  Building2,
  Globe,
  MapPin,
  Users,
  Briefcase,
  Loader2,
  Save,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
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

const CompanyProfile = ({ userId }: { userId: string }) => {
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

  const watchedValues = watch();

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
      toast.success("Logo uploaded. Save your company profile to publish it.");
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
        toast.success(pendingLogo ? "Company details saved; logo still needs uploading" : "Company profile updated successfully!");
      } else {
        await createCompany(payload).unwrap();
        toast.success(pendingLogo ? "Company created; logo still needs uploading" : "Company profile created successfully!");
      }
    } catch (error: unknown) {
      const refused = Object.entries(apiFieldErrors(error)).filter(([field]) => field in data);
      refused.forEach(([field, message], index) => setError(field as keyof CompanyFormValues, { message }, { shouldFocus: index === 0 }));
      toast.error(refused.length ? "Your changes are not saved. Check the marked fields." : assetErrorMessage(error, "Failed to save company profile"));
    }
  };

  if (isFetching) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-[#163B5C]/10 bg-[#F6F8FB] py-20">
        <Loader2 className="h-8 w-8 animate-spin text-[#163B5C]" />
        <p className="mt-3 text-sm font-medium text-[#516C83]">
          Loading company profile...
        </p>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit, () => { toast.error("Your changes are not saved. Check the marked fields."); })} className="space-y-6">
      <Card className="relative overflow-hidden rounded-3xl border border-[#163B5C]/10 bg-white p-6 shadow-sm md:p-8">
        <div className="absolute left-0 top-0 h-full w-1.5 bg-gradient-to-b from-[#163B5C] to-[#516C83]" />

        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-[#163B5C]/10 p-3">
              <Building2 className="h-6 w-6 text-[#163B5C]" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-[#163B5C]">
                Company Identity
              </h2>
              <p className="font-medium text-[#516C83]">
                Define your brand presence
              </p>
            </div>
          </div>

          <Button
            type="submit"
            disabled={isUpdating || isCreating || isUploading || (!isDirty && !pendingLogo)}
            className="h-12 rounded-2xl bg-gradient-to-r from-[#163B5C] to-[#516C83] px-8 font-black text-white shadow-lg shadow-[#163B5C]/15 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-50"
          >
            {isUpdating || isCreating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Save Changes
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left: Branding & Preview */}
          <div className="space-y-8 lg:col-span-4">
            <div className="group relative">
              <Label className="mb-3 block text-sm font-black text-[#163B5C]">
                Company Logo
              </Label>
              <div className="group relative mx-auto flex aspect-square w-full max-w-[240px] items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed border-[#163B5C]/15 bg-[#F6F8FB] transition-colors group-hover:border-[#163B5C]/40">
                {(logoPreview || logoUrl) ? (
                  <img
                    src={logoPreview || logoUrl}
                    alt="Company logo"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="p-6 text-center">
                    <Upload className="mx-auto mb-2 h-10 w-10 text-[#516C83]/40" />
                    <p className="text-xs font-semibold text-[#516C83]/60">
                      JPEG, PNG or WebP up to 5 MB
                    </p>
                  </div>
                )}

                <div className="absolute inset-0 flex items-center justify-center bg-[#163B5C]/55 opacity-0 transition-opacity group-hover:opacity-100">
                  <Input
                    id="logo-upload"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleLogoUpload}
                    className="hidden"
                    disabled={isUploading}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => document.getElementById("logo-upload")?.click()}
                    className="rounded-2xl bg-white/90 font-black text-[#163B5C] hover:bg-white"
                  >
                    {isUploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Change Logo"
                    )}
                  </Button>
                </div>
              </div>
              {isUploading && <p role="status" className="mt-2 text-xs text-[#516C83]">Uploading your logo…</p>}
              {logoError && <div role="alert" className="mt-2 space-y-2 text-xs text-red-700">
                <p>Logo not saved: {logoError}</p>
                {pendingLogo && <Button type="button" variant="outline" disabled={isUploading} onClick={() => void uploadLogo(pendingLogo)}>Retry upload</Button>}
              </div>}
            </div>

            <div className="rounded-3xl border border-[#163B5C]/10 bg-[#F6F8FB] p-6">
              <h4 className="mb-4 flex items-center gap-2 text-sm font-black uppercase tracking-wider text-[#163B5C]">
                <Sparkles className="h-4 w-4" />
                Live Preview
              </h4>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl bg-white p-2 shadow-sm">
                    {(logoPreview || logoUrl) ? (
                      <img src={logoPreview || logoUrl} alt="" className="object-contain" />
                    ) : (
                      <Building2 className="h-5 w-5 text-[#516C83]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-1 text-sm font-black text-[#163B5C]">
                      {watchedValues.companyName || "Your Company Name"}
                    </p>
                    <p className="text-xs font-medium text-[#516C83]">
                      {watchedValues.industries || "Industry"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge
                    variant="secondary"
                    className="rounded-full border-[#163B5C]/10 bg-white px-2 py-1 text-[10px] text-[#516C83]"
                  >
                    <Users className="mr-1 h-3 w-3" />{" "}
                    {watchedValues.companySize}
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="rounded-full border-[#163B5C]/10 bg-white px-2 py-1 text-[10px] text-[#516C83]"
                  >
                    <MapPin className="mr-1 h-3 w-3" />{" "}
                    {watchedValues.companyLocation || "Location"}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Form Fields */}
          <div className="space-y-6 lg:col-span-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label
                  htmlFor="companyName"
                  className="text-sm font-black text-[#163B5C]"
                >
                  Company Name
                </Label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#516C83]">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <Input
                    id="companyName"
                    {...register("companyName", { validate: (value) => !!value.trim() || "Enter your company's name", maxLength: { value: 140, message: "Use 140 characters or fewer" } })}
                    {...errorProps("companyName", errors.companyName?.message)}
                    placeholder="e.g. TechCorp Inc."
                    className="h-12 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] pl-11 font-medium focus:border-[#163B5C] focus:ring-[#163B5C]/5"
                  />
                </div>
                <FieldError id="companyName" message={errors.companyName?.message} />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="industries"
                  className="text-sm font-black text-[#163B5C]"
                >
                  Industries
                </Label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#516C83]">
                    <Briefcase className="h-4 w-4" />
                  </div>
                  <Input
                    id="industries"
                    {...register("industries", { validate: (value) => !!value.trim() || "Enter your industry, such as Healthcare" })}
                    {...errorProps("industries", errors.industries?.message)}
                    list="company-industries"
                    placeholder="e.g. Information Technology"
                    className="h-12 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] pl-11 font-medium focus:border-[#163B5C] focus:ring-[#163B5C]/5"
                  />
                </div>
                <FieldError id="industries" message={errors.industries?.message} />
                <datalist id="company-industries">{INDUSTRIES.map((name) => <option key={name} value={name} />)}</datalist>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="companySize"
                  className="text-sm font-black text-[#163B5C]"
                >
                  Company Size
                </Label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#516C83]">
                    <Users className="h-4 w-4" />
                  </div>
                  <select
                    id="companySize"
                    {...register("companySize")}
                    className="flex h-12 w-full appearance-none rounded-2xl border border-[#163B5C]/10 bg-[#F6F8FB] py-2 pl-11 pr-3 text-sm font-medium focus:border-[#163B5C] focus:outline-none focus:ring-2 focus:ring-[#163B5C]/5"
                  >
                    <option value="1-10">1-10 employees</option>
                    <option value="11-50">11-50 employees</option>
                    <option value="51-200">51-200 employees</option>
                    <option value="201-500">201-500 employees</option>
                    <option value="501-1000">501-1000 employees</option>
                    <option value="1000+">1000+ employees</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="companyLocation"
                  className="text-sm font-black text-[#163B5C]"
                >
                  Location
                </Label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#516C83]">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <Input
                    id="companyLocation"
                    {...register("companyLocation", { validate: (value) => !!value.trim() || "Enter a city and country" })}
                    {...errorProps("companyLocation", errors.companyLocation?.message)}
                    placeholder="e.g. San Francisco, CA"
                    className="h-12 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] pl-11 font-medium focus:border-[#163B5C] focus:ring-[#163B5C]/5"
                  />
                </div>
                <FieldError id="companyLocation" message={errors.companyLocation?.message} />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label
                  htmlFor="website"
                  className="text-sm font-black text-[#163B5C]"
                >
                  Website
                </Label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#516C83]">
                    <Globe className="h-4 w-4" />
                  </div>
                  <Input
                    id="website"
                    {...register("website", { validate: (value) => webAddress(value) !== null || "Enter a web address, such as https://example.com" })}
                    {...errorProps("website", errors.website?.message)}
                    placeholder="https://techcorp.com"
                    className="h-12 rounded-2xl border-[#163B5C]/10 bg-[#F6F8FB] pl-11 font-medium focus:border-[#163B5C] focus:ring-[#163B5C]/5"
                  />
                </div>
                <FieldError id="website" message={errors.website?.message} />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label
                  htmlFor="description"
                  className="text-sm font-black text-[#163B5C]"
                >
                  About Company
                </Label>
                <Textarea
                  id="description"
                  {...register("description", { validate: (value) => !!value.trim() || "Tell candidates what your company does", maxLength: { value: COMPANY_ABOUT_MAX, message: `Use ${COMPANY_ABOUT_MAX} characters or fewer` } })}
                  {...errorProps("description", errors.description?.message)}
                  placeholder="We build great software..."
                  rows={6}
                  className="rounded-3xl border-[#163B5C]/10 bg-[#F6F8FB] p-4 font-medium focus:border-[#163B5C] focus:ring-[#163B5C]/5"
                />
                <FieldError id="description" message={errors.description?.message} />
              </div>
            </div>
          </div>
        </div>
      </Card>
    </form>
  );
};

export default CompanyProfile;
