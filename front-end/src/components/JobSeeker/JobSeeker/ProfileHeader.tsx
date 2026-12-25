"use client";
import { memo, useRef } from "react";
import { Controller, useFormContext, useFormState } from "react-hook-form";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { toast } from "sonner";
import Avatar from "@/src/components/common/Avatar";
import { errorProps } from "@/src/components/feedback/FieldError";
import { Panel } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { NativeSelect } from "@/src/components/ui/native-select";
import { Textarea } from "@/src/components/ui/textarea";
import { validateAssetFile } from "@/src/lib/assetUpload";
import { ABOUT_MAX, HEADLINE_MAX } from "@/src/lib/profileRules";
import { START_WORDS } from "@/src/lib/profileWords";
import type { ProfileFormValues } from "@/src/types";

/** Who you are: photo, name, headline, place and a few lines. */
const AboutYou = memo(({ name, imagePreview, onImageChange }: { name?: string; imagePreview: string | null; onImageChange: (file: File, preview: string) => void }) => {
  const picker = useRef<HTMLInputElement>(null);
  const { control, register, watch } = useFormContext<ProfileFormValues>(), { errors } = useFormState({ control });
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
  const tooLong = (max: number) => ({ value: max, message: `Use ${max.toLocaleString("en-US")} characters or fewer` });
  return <Panel title="About you">
    <div className="flex flex-wrap items-center gap-4"><Avatar name={name} src={imagePreview || undefined} className="size-19 text-2xl" />
      <input ref={picker} type="file" onChange={choose} accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="hidden" aria-label="Profile photo" />
      <Button type="button" variant="outline" onClick={() => picker.current?.click()}>Change photo</Button><p className="text-note text-ink-soft">JPEG, PNG or WebP, up to 5 MB</p></div>
    <div className="grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
      <Field id="name" label="Full name" error={errors.name?.message}><Input id="name" autoComplete="name" {...register("name", { validate: (value) => value.trim().length >= 3 || "Enter your name, with at least 3 letters", maxLength: tooLong(100) })} {...errorProps("name", errors.name?.message)} /></Field>
      <Field id="headline" label="Headline" error={errors.headline?.message}><Input id="headline" placeholder="Frontend developer" {...register("headline", { validate: (value) => !!value.trim() || "Add a headline, such as Frontend developer", maxLength: tooLong(HEADLINE_MAX) })} {...errorProps("headline", errors.headline?.message)} /></Field>
      <Field id="location" label="Place" error={errors.location?.message}><Input id="location" placeholder="City, country" {...register("location")} {...errorProps("location", errors.location?.message)} /></Field>
      <Field id="availability" label="Can start"><NativeSelect id="availability" {...register("availability")}><option value="">Choose</option>{Object.entries(START_WORDS).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</NativeSelect></Field>
      <Field id="phoneNumber" label="Phone number" error={errors.phoneNumber?.message}><Controller control={control} name="phoneNumber" render={({ field }) => <PhoneInput id="phoneNumber" {...field} inputComponent={Input} />} /></Field></div>
    <Field id="bio" label="A few lines about you" error={errors.bio?.message} hint={`${(watch("bio") || "").length.toLocaleString("en-US")} of ${ABOUT_MAX.toLocaleString("en-US")} characters`}>
      <Textarea id="bio" rows={4} placeholder="What you do, what you are good at and what you want next." {...register("bio", { maxLength: tooLong(ABOUT_MAX) })} {...errorProps("bio", errors.bio?.message)} /></Field>
  </Panel>;
});
AboutYou.displayName = "AboutYou";
export default AboutYou;
