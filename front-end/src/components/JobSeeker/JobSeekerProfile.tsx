"use client";

import { useState, useEffect, useCallback, memo } from "react";
import { useForm, FormProvider, useFormContext, useFormState } from "react-hook-form";
import { Card } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import {
  User,
  Save,
  X,
  Loader2,
  Sparkles,
  ShieldCheck,
  Edit3,
} from "lucide-react";
import {
  useGetSeekerProfileQuery,
  useCreateSeekerProfileMutation,
  useUpdateSeekerProfileMutation,
} from "@/src/redux/features/seeker/seekerApi";
import { useUpdateProfileMutation } from "@/src/redux/features/user/userApi";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import { assetErrorMessage } from "@/src/lib/assetUpload";
import { apiFieldErrors } from "@/src/lib/apiErrors";
import { ABOUT_MAX, profileField } from "@/src/lib/profileRules";
import FieldError, { errorProps } from "@/src/components/feedback/FieldError";
import { useAppSelector, useAppDispatch } from "@/src/redux/hooks";
import {
  selectCurrentUser,
  selectToken,
  setUser,
} from "@/src/redux/features/auth/authSlice";
import { toast } from "sonner";
import { ProfileFormValues } from "@/src/types";

// Sub-components
import ProfileHeader from "./JobSeeker/ProfileHeader";
import SkillsSection from "./JobSeeker/Skillssection";
import ExperienceSection from "./JobSeeker/Experiencesection";
import EducationSection from "./JobSeeker/Educationsection";
import ResumePortfolioSection from "./JobSeeker/Resumeportfoliosection";
import {
  LogisticsSection,
  ProjectsSection,
  SocialLinksSection,
} from "./JobSeeker/LogisticsAndProjects";

// Bio section — isolated so typing doesn't re-render siblings
const BioSection = memo(
  ({ editing, bio }: { editing: boolean; bio: string }) => {
    const { register, watch, control } = useFormContext<ProfileFormValues>();
    const { errors } = useFormState({ control });
    const length = (watch("bio") || "").length;
    return (
      <Card className="overflow-hidden rounded-3xl border border-[#163B5C]/10 bg-white/95 shadow-sm backdrop-blur pt-0">
        <div className="border-b border-[#E1E8EF]/70 bg-gradient-to-r from-[#163B5C]/8 to-[#516C83]/8 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#163B5C] text-white shadow-lg shadow-[#163B5C]/15">
              <User className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-[#516C83]">
                Summary
              </p>
              <h3 className="text-xl font-black text-[#163B5C]">About Me</h3>
            </div>
          </div>
        </div>
        <div className="p-5 md:p-6">
          {editing ? (<>
            <textarea
              aria-label="About me"
              {...register("bio", { maxLength: { value: ABOUT_MAX, message: `Use ${ABOUT_MAX} characters or fewer` } })}
              {...errorProps("bio", errors.bio?.message)}
              placeholder="Write a brief professional summary..."
              className="min-h-[170px] w-full resize-none rounded-2xl border border-transparent bg-[#F4F7F8] p-4 text-[#163B5C] outline-none placeholder:text-[#516C83]/55 focus:border-[#163B5C]/15 focus:bg-white focus:ring-2 focus:ring-[#163B5C]/10"
            />
            <p className={`mt-1 text-right text-xs ${length > ABOUT_MAX ? "font-semibold text-red-700" : "text-[#516C83]"}`}>{length} / {ABOUT_MAX}</p>
            <FieldError id="bio" message={errors.bio?.message} />
          </>) : (
            <p className="min-h-[110px] text-base font-medium leading-8 text-[#516C83]">
              {bio || "No bio added yet. Tell us about your journey!"}
            </p>
          )}
        </div>
      </Card>
    );
  },
);
BioSection.displayName = "BioSection";

const calculateProfileStrength = (data: any, user: any) => {
  if (!data && !user) return 0;
  let strength = 0;

  // Basic Info (20%)
  if (data?.designation) strength += 5;
  if (data?.aboutMe) strength += 10;
  if (data?.userLocation) strength += 5;

  // Visual & Identity (10%)
  if (user?.image) strength += 10;

  // Skills (15%)
  if (data?.skills?.length > 0) strength += 15;

  // Experience (15%)
  if (data?.workExperiences?.length > 0) strength += 15;

  // Education (10%)
  if (data?.educations?.length > 0) strength += 10;

  // Projects (15%)
  if (data?.recentProjects?.length > 0) strength += 15;

  // Portfolio & Social (15%)
  if (data?.resume?.resumeLink) strength += 5;
  if (data?.portfolio) strength += 5;
  const social = data?.socialProfiles;
  if (social?.linkedin || social?.github || social?.twitter) strength += 5;

  return Math.min(strength, 100);
};

const ProfileStrengthIndicator = ({ strength }: { strength: number }) => {
  const checklist = [
    { label: "Core details", done: strength > 0 },
    { label: "Profile depth", done: strength >= 50 },
    { label: "Recruiter ready", done: strength >= 85 },
  ];

  return (
    <Card className="overflow-hidden rounded-3xl border-none bg-gradient-to-br from-[#163B5C] to-[#516C83] text-white shadow-xl shadow-[#163B5C]/20">
      <div className="relative p-6">
        <div className="absolute right-0 top-0 h-28 w-28 rounded-bl-[3rem] bg-white/10" />
        <div className="relative z-10">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-white/65">
                  Completion
                </p>
                <h4 className="font-black">Profile Strength</h4>
              </div>
            </div>
            <span className="text-3xl font-black">{strength}%</span>
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white transition-all duration-1000"
              style={{ width: `${strength}%` }}
            />
          </div>
          <p className="mt-3 text-sm font-medium leading-6 text-white/75">
            {strength < 100
              ? "Complete your profile to stand out to top recruiters."
              : "Perfect. Your profile is fully optimized."}
          </p>

          <div className="mt-5 space-y-2">
            {checklist.map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-2 rounded-2xl bg-white/10 px-3 py-2 text-sm font-bold text-white/85"
              >
                {item.done ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <div className="h-4 w-4 rounded-full border border-white/40" />
                )}
                {item.label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
};

interface JobSeekerProfileProps {
  userId: string;
}

const JobSeekerProfile = ({ userId }: JobSeekerProfileProps) => {
  const [editing, setEditing] = useState(false);
  const [imageState, setImageState] = useState<{
    file: File | null;
    preview: string | null;
    uploadedUrl?: string;
  }>({
    file: null,
    preview: null,
  });

  const currentUser = useAppSelector(selectCurrentUser);
  const token = useAppSelector(selectToken);
  const dispatch = useAppDispatch();

  const { data: profileResponse, isLoading: isFetching } =
    useGetSeekerProfileQuery();
  const [createProfile, { isLoading: isCreating }] =
    useCreateSeekerProfileMutation();
  const [updateSeekerProfile, { isLoading: isUpdatingSeeker }] =
    useUpdateSeekerProfileMutation();
  const [updateUserBasicInfo, { isLoading: isUpdatingUser }] =
    useUpdateProfileMutation();

  const [uploadFile, { isLoading: isUploading }] = useUploadFileMutation();
  const isSaving = isUpdatingSeeker || isCreating || isUpdatingUser || isUploading;
  const profileData = (profileResponse as any)?.data;

  const methods = useForm<ProfileFormValues>({
    defaultValues: {
      name: "",
      phoneNumber: "",
      headline: "",
      bio: "",
      location: "",
      website: "",
      resume: "",
      skills: [],
      totalExperience: "",
      experienceLevel: "",
      availability: "",
      jobType: "",
      socialProfiles: {
        linkedin: "",
        github: "",
        twitter: "",
      },
      recentProjects: [],
      experience: [],
      education: [],
    },
    // mode: "onChange" intentionally omitted — validate on submit only for perf
  });

  const { handleSubmit, reset, setError } = methods;

  // Populate form once data arrives
  useEffect(() => {
    // Avoid wiping in-progress edits when a separate user/profile request refetches.
    if (editing || (!profileData && !currentUser)) return;
    const data = profileData || {};
    reset({
      name: currentUser?.name || "",
      phoneNumber: currentUser?.phoneNumber || "",
      headline: data.designation || "",
      bio: data.aboutMe || "",
      location: data.userLocation || "",
      website: data.portfolio || "",
      resume: data.resume?.resumeLink || "",
      skills: data.skills || [],
      totalExperience: data.totalExperience || "",
      experienceLevel: data.experienceLevel || "",
      availability: data.availability || "",
      jobType: data.jobType || "",
      socialProfiles: {
        linkedin: data.socialProfiles?.linkedin || "",
        github: data.socialProfiles?.github || "",
        twitter: data.socialProfiles?.twitter || "",
      },
      recentProjects: data.recentProjects || [],
      experience:
        data.workExperiences?.map((exp: any) => ({
          id: exp._id || Math.random().toString(),
          title: exp.position,
          company: exp.companyName,
          startDate: exp.durationFrom,
          endDate: exp.durationTo === "Present" ? "" : exp.durationTo,
          current: exp.durationTo === "Present",
          description: exp.responsibilities?.[0] || "",
        })) || [],
      education:
        data.educations?.map((edu: any) => ({
          id: edu._id || Math.random().toString(),
          institution: edu.school,
          degree: edu.degree,
          startDate: edu.year?.split(" - ")[0] || "",
          endDate:
            edu.year?.split(" - ")[1] === "Present"
              ? ""
              : edu.year?.split(" - ")[1],
          current: edu.year?.includes("Present") || false,
        })) || [],
    });
    if (currentUser?.image)
      setImageState({ file: null, preview: currentUser.image });
  }, [profileData, currentUser, reset, editing]);

  const handleImageChange = useCallback((file: File, preview: string) => {
    setImageState({ file, preview });
  }, []);

  const toggleEdit = useCallback(() => {
    if (editing) {
      reset();
      setImageState({ file: null, preview: currentUser?.image || null });
    }
    setEditing((v) => !v);
  }, [editing, reset, currentUser?.image]);

  const onSubmit = async (data: ProfileFormValues) => {
    // Save personal details independently of image storage. A failed upload must
    // never roll back a successful text update or wipe the form.
    try {
      const basicChanges: Record<string, string> = {};
      if (data.name !== currentUser?.name) basicChanges.name = data.name;
      if (data.phoneNumber !== currentUser?.phoneNumber) basicChanges.phoneNumber = data.phoneNumber;
      if (Object.keys(basicChanges).length) {
        const updated = await updateUserBasicInfo(basicChanges).unwrap();
        if (updated?.data && token) dispatch(setUser({ user: { ...updated.data, id: updated.data.id || updated.data._id }, token }));
      }

      const seekerProfileData = {
        userLocation: data.location, designation: data.headline, aboutMe: data.bio,
        skills: data.skills, totalExperience: data.totalExperience,
        experienceLevel: data.experienceLevel, availability: data.availability,
        jobType: data.jobType, socialProfiles: data.socialProfiles,
        recentProjects: data.recentProjects,
        workExperiences: data.experience?.map((exp) => ({
          position: exp.title, durationFrom: exp.startDate,
          durationTo: exp.current ? "Present" : exp.endDate,
          companyName: exp.company, responsibilities: [exp.description],
        })),
        educations: data.education?.map((edu) => ({
          school: edu.institution, degree: edu.degree,
          year: `${edu.startDate} - ${edu.endDate || "Present"}`,
        })),
        resume: { resumeName: "Resume", resumeLink: data.resume || "" },
        portfolio: data.website,
        profileStrength: calculateProfileStrength({
          designation: data.headline, aboutMe: data.bio, userLocation: data.location,
          skills: data.skills, workExperiences: data.experience, educations: data.education,
          recentProjects: data.recentProjects, resume: { resumeLink: data.resume },
          portfolio: data.website, socialProfiles: data.socialProfiles,
        }, currentUser),
      };
      if (profileData?._id) await updateSeekerProfile(seekerProfileData as any).unwrap();
      else await createProfile(seekerProfileData as any).unwrap();
    } catch (error: unknown) {
      const refused = Object.entries(apiFieldErrors(error));
      refused.forEach(([field, message]) => setError(profileField(field) as keyof ProfileFormValues, { message }));
      toast.error(refused[0] ? `Your profile is not saved. ${refused[0][1]}` : assetErrorMessage(error, "Unable to save profile details. Your edits are still here."));
      return;
    }

    if (imageState.file) {
      try {
        const imageUrl = imageState.uploadedUrl || (await uploadFile({ file: imageState.file, kind: "avatar" }).unwrap()).data.url;
        setImageState(previous => ({ ...previous, uploadedUrl: imageUrl }));
        const updated = await updateUserBasicInfo({ image: imageUrl }).unwrap();
        if (updated?.data && token) dispatch(setUser({ user: { ...updated.data, id: updated.data.id || updated.data._id }, token }));
        setImageState({ file: null, preview: imageUrl });
      } catch (error: unknown) {
        toast.warning(`Other profile changes were saved, but the photo was not: ${assetErrorMessage(error, "Try again")}`);
        // Keep editing and the selected file, so Save Changes retries only what failed.
        return;
      }
    }
    setEditing(false);
    toast.success("Profile saved successfully");
  };

  if (isFetching) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-[#163B5C]/10 bg-[#F6F8FB] py-20">
        <Loader2 className="mb-4 h-10 w-10 animate-spin text-[#163B5C]" />
        <p className="font-semibold text-[#516C83]">Loading your profile...</p>
      </div>
    );
  }

  return (
    <FormProvider {...methods}>
      <div className="space-y-7">
        <div className="flex flex-col gap-4 rounded-3xl border border-[#163B5C]/10 bg-[#F6F8FB] p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-[#516C83]">
              Profile Control
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-[#163B5C]">
              Your Professional Profile
            </h2>
            <p className="mt-1 text-sm font-medium text-[#516C83]">
              Keep the details aligned, complete, and recruiter-ready.
            </p>
          </div>
          {editing ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                onClick={toggleEdit}
                className="h-11 rounded-2xl border-[#163B5C]/20 px-5 font-black text-[#163B5C] transition-all hover:-translate-y-0.5 hover:bg-[#163B5C]/5"
                disabled={isSaving}
              >
                <X className="mr-2 h-4 w-4" /> Cancel
              </Button>
              <Button
                onClick={() => { methods.clearErrors(); void handleSubmit(onSubmit, () => { toast.error("Your profile is not saved. Check the marked fields."); })(); }}
                className="h-11 rounded-2xl bg-[#163B5C] px-5 font-black text-white shadow-xl shadow-[#163B5C]/20 transition-all hover:-translate-y-0.5 hover:bg-[#516C83]"
                disabled={isSaving}
              >
                {isSaving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save Changes
              </Button>
            </div>
          ) : (
            <Button
              onClick={toggleEdit}
              className="h-11 rounded-2xl bg-[#163B5C] px-6 font-black text-white shadow-xl shadow-[#163B5C]/20 transition-all hover:-translate-y-0.5 hover:bg-[#516C83]"
            >
              <Edit3 className="mr-2 h-4 w-4" />
              Edit Profile
            </Button>
          )}
        </div>

        <ProfileHeader
          editing={editing}
          control={methods.control}
          register={methods.register}
          currentUser={currentUser}
          profileData={profileData}
          imagePreview={imageState.preview}
          onImageChange={handleImageChange}
        />

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Left Column: Timeline, Projects, Bio, Skills */}
          <div className="space-y-8">
            <BioSection editing={editing} bio={profileData?.aboutMe || ""} />
            <SkillsSection
              editing={editing}
              profileSkills={profileData?.skills || []}
            />
            <ProjectsSection editing={editing} />
            <ExperienceSection editing={editing} />
            <EducationSection editing={editing} />
          </div>

          {/* Right Column (Sidebar): Stats, Logistics, Presence, Documents */}
          <aside className="space-y-8 lg:sticky lg:top-24">
            <ProfileStrengthIndicator
              strength={calculateProfileStrength(profileData, currentUser)}
            />
            <LogisticsSection editing={editing} />
            <SocialLinksSection editing={editing} />
            <ResumePortfolioSection editing={editing} profileData={profileData} />
          </aside>
        </div>
      </div>
    </FormProvider>
  );
};

export default JobSeekerProfile;
