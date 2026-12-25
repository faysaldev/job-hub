"use client";
import { memo, useRef } from "react";
import { Controller, useFormContext, useFormState } from "react-hook-form";
import { Camera, Mail, MapPin, Phone } from "lucide-react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { toast } from "sonner";
import Avatar from "@/src/components/common/Avatar";
import { errorProps } from "@/src/components/feedback/FieldError";
import { Fact } from "@/src/components/public/DetailHeader";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { validateAssetFile } from "@/src/lib/assetUpload";
import { HEADLINE_MAX } from "@/src/lib/profileRules";
import type { AuthUser } from "@/src/redux/features/auth/authSlice";
import type { ProfileFormValues } from "@/src/types";

interface Props { editing: boolean; currentUser: AuthUser | null; headline?: string; location?: string; imagePreview: string | null; onImageChange: (file: File, preview: string) => void }

const ProfileHeader = memo(({ editing, currentUser, headline, location, imagePreview, onImageChange }: Props) => {
  const picker = useRef<HTMLInputElement>(null);
  const { control, register } = useFormContext<ProfileFormValues>(), { errors } = useFormState({ control });
  const choose = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    const issue = validateAssetFile(file, "avatar");
    if (issue) { toast.error(issue); return; }
    const reader = new FileReader();
    reader.onloadend = () => onImageChange(file, reader.result as string);
    reader.readAsDataURL(file);
  };
  return (
    <section className="rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-7"><div className="flex flex-col gap-6 sm:flex-row">
      <div className="shrink-0"><Avatar name={currentUser?.name} src={imagePreview || undefined} className="size-24 text-3xl" />
        {editing && <><input ref={picker} type="file" onChange={choose} accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="hidden" aria-label="Profile photo" />
          <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => picker.current?.click()}><Camera />Photo</Button></>}</div>
      {!editing ? <div className="min-w-0"><h2 className="text-2xl font-semibold tracking-tight wrap-break-word text-ink">{currentUser?.name}</h2><p className="mt-1 text-ink-soft">{headline || "No headline yet"}</p>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft"><Fact icon={Mail}><span className="min-w-0 break-all">{currentUser?.email}</span></Fact><Fact icon={Phone}>{currentUser?.phoneNumber || "No phone number"}</Fact><Fact icon={MapPin}>{location || "No location"}</Fact></ul></div>
        : <div className="grid min-w-0 flex-1 gap-4 sm:grid-cols-2">
          <Field id="name" label="Full name" error={errors.name?.message}><Input id="name" {...register("name", { validate: (value) => value.trim().length >= 3 || "Enter your name, with at least 3 letters", maxLength: { value: 100, message: "Use 100 characters or fewer" } })} {...errorProps("name", errors.name?.message)} /></Field>
          <Field id="headline" label="Headline" error={errors.headline?.message}><Input id="headline" placeholder="Frontend developer" {...register("headline", { validate: (value) => !!value.trim() || "Add a headline, such as Frontend Developer", maxLength: { value: HEADLINE_MAX, message: `Use ${HEADLINE_MAX} characters or fewer` } })} {...errorProps("headline", errors.headline?.message)} /></Field>
          <Field id="phoneNumber" label="Phone number" error={errors.phoneNumber?.message}><Controller control={control} name="phoneNumber" render={({ field }) => <PhoneInput id="phoneNumber" {...field} inputComponent={Input} />} /></Field>
          <Field id="location" label="Location" error={errors.location?.message}><Input id="location" placeholder="City, country" {...register("location")} {...errorProps("location", errors.location?.message)} /></Field></div>}
    </div></section>
  );
});
ProfileHeader.displayName = "ProfileHeader";
export default ProfileHeader;
