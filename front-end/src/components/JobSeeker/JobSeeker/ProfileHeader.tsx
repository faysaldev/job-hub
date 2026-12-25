"use client";

import { memo, useRef, useState } from "react";
import { Controller, Control, UseFormRegister, useFormState } from "react-hook-form";
import { Card } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { Input } from "@/src/components/ui/input";
import { User, Mail, Phone, MapPin, Camera } from "lucide-react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { cn } from "@/src/lib/utils";
import { ProfileFormValues } from "@/src/types";
import { validateAssetFile } from "@/src/lib/assetUpload";
import { toast } from "sonner";
import { HEADLINE_MAX } from "@/src/lib/profileRules";
import FieldError, { errorProps } from "@/src/components/feedback/FieldError";

interface ProfileHeaderProps {
  editing: boolean;
  control: Control<ProfileFormValues>;
  register: UseFormRegister<ProfileFormValues>;
  currentUser: any;
  profileData: any;
  imagePreview: string | null;
  onImageChange: (file: File, preview: string) => void;
}

const ProfileHeader = memo(
  ({
    editing,
    control,
    register,
    currentUser,
    profileData,
    imagePreview,
    onImageChange,
  }: ProfileHeaderProps) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { errors } = useFormState({ control });

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      e.target.value = "";
      const issue = validateAssetFile(file, "avatar");
      if (issue) { toast.error(issue); return; }
      const reader = new FileReader();
      reader.onloadend = () => onImageChange(file, reader.result as string);
      reader.readAsDataURL(file);
    };

    return (
      <Card className="p-8 border-line bg-white overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-2 bg-ink" />
        <div className="flex flex-col md:flex-row gap-8 items-center md:items-start">
          {/* Avatar */}
          <div className="flex-shrink-0 relative group">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              className="hidden"
            />
            <div
              className={cn(
                "bg-ink rounded-3xl p-1 w-32 h-32 flex items-center justify-center shadow-lg transition-all duration-300",
                editing
                  ? "cursor-pointer hover:scale-105"
                  : "group-hover:scale-105",
              )}
              onClick={() => editing && fileInputRef.current?.click()}
            >
              <div className="bg-gray-50 border-4 border-white rounded-2xl w-28 h-28 flex items-center justify-center overflow-hidden relative">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="h-14 w-14 text-ink" />
                )}
                {editing && (
                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                    <Camera className="text-white h-8 w-8" />
                  </div>
                )}
              </div>
            </div>
            {editing && (
              <Badge
                className="absolute -bottom-2 -right-2 bg-white text-ink border-line cursor-pointer hover:bg-gray-50"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="h-3 w-3 mr-1" /> Change
              </Badge>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 text-center md:text-left">
            <div className="space-y-1">
              {editing ? (<>
                <Input
                  aria-label="Your full name"
                  {...register("name", { validate: (value) => value.trim().length >= 3 || "Enter your name, with at least 3 letters", maxLength: { value: 100, message: "Use 100 characters or fewer" } })}
                  {...errorProps("name", errors.name?.message)}
                  placeholder="Your Full Name"
                  className="text-2xl max-w-md"
                />
                <FieldError id="name" message={errors.name?.message} /></>
              ) : (
                <h3 className="text-3xl font-semibold text-ink">
                  {profileData?.userId?.name || currentUser?.name}
                </h3>
              )}
              {editing ? (<>
                <Input
                  aria-label="Professional headline"
                  {...register("headline", { validate: (value) => !!value.trim() || "Add a headline, such as Frontend Developer", maxLength: { value: HEADLINE_MAX, message: `Use ${HEADLINE_MAX} characters or fewer` } })}
                  {...errorProps("headline", errors.headline?.message)}
                  placeholder="Professional Headline"
                  className="mt-2 text-lg"
                />
                <FieldError id="headline" message={errors.headline?.message} /></>
              ) : (
                <p className="text-xl text-ink-soft font-medium italic">
                  {profileData?.designation || "No headline set"}
                </p>
              )}
            </div>

            <div className="flex flex-wrap justify-center md:justify-start items-center gap-6 text-ink-soft mt-4 font-medium">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-brand-50 rounded-lg">
                  <Mail className="h-4 w-4 text-ink" />
                </div>
                <span>{currentUser?.email}</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-brand-50 rounded-lg">
                  <Phone className="h-4 w-4 text-ink" />
                </div>
                {editing ? (<div>
                  <Controller
                    control={control}
                    name="phoneNumber"
                    render={({ field }) => (
                      <PhoneInput
                        placeholder="Enter phone number"
                        {...field}
                        className="flex h-8 w-full rounded-md border border-line bg-background px-3 py-2 text-sm"
                      />
                    )}
                  />
                  <FieldError id="phoneNumber" message={errors.phoneNumber?.message} /></div>
                ) : (
                  <span>
                    {profileData?.userId?.phoneNumber || "No phone added"}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-brand-50 rounded-lg">
                  <MapPin className="h-4 w-4 text-ink" />
                </div>
                {editing ? (
                  <Input
                    aria-label="Location"
                    {...register("location")}
                    placeholder="City, Country"
                    className="h-8 max-w-[200px]"
                  />
                ) : (
                  <span>{profileData?.userLocation || "Location not set"}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>
    );
  },
);

ProfileHeader.displayName = "ProfileHeader";
export default ProfileHeader;
