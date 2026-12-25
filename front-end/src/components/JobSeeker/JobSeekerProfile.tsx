"use client";

import { useState, useEffect, useCallback, memo } from "react";
import { useForm, FormProvider, useFormContext, useFormState } from "react-hook-form";
import { Pencil } from "lucide-react";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { DetailCard } from "@/src/components/public/DetailHeader";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Textarea } from "@/src/components/ui/textarea";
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
import { errorProps } from "@/src/components/feedback/FieldError";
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
import HistorySection from "./JobSeeker/HistorySection";
import ResumePortfolioSection from "./JobSeeker/Resumeportfoliosection";
import {
  LogisticsSection,
  ProjectsSection,
  SocialLinksSection,
} from "./JobSeeker/LogisticsAndProjects";

// On its own, so typing does not draw the other parts again.
const BioSection = memo(({ editing, bio }: { editing: boolean; bio: string }) => {
  const { register, watch, control } = useFormContext<ProfileFormValues>();
  const { errors } = useFormState({ control });
  return (
    <DetailCard title="About me">
      {editing ? <Field id="bio" label={<span className="sr-only">About me</span>} error={errors.bio?.message} hint={`${(watch("bio") || "").length} of ${ABOUT_MAX} characters`}>
        <Textarea id="bio" rows={7} placeholder="What you do, what you are good at and what you want next." {...register("bio", { maxLength: { value: ABOUT_MAX, message: `Use ${ABOUT_MAX} characters or fewer` } })} {...errorProps("bio", errors.bio?.message)} /></Field>
        : <p className="whitespace-pre-wrap leading-7 text-ink-soft">{bio || "Nothing written yet."}</p>}
    </DetailCard>
  );
});
BioSection.displayName = "BioSection";

const JobSeekerProfile = () => {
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

  const { data: profileResponse, isLoading: isFetching, isError, refetch } =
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
          id: exp._id || crypto.randomUUID(),
          title: exp.position,
          company: exp.companyName,
          startDate: exp.durationFrom,
          endDate: exp.durationTo === "Present" ? "" : exp.durationTo,
          current: exp.durationTo === "Present",
          description: exp.responsibilities?.[0] || "",
        })) || [],
      education:
        data.educations?.map((edu: any) => ({
          id: edu._id || crypto.randomUUID(),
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
      if (data.phoneNumber && data.phoneNumber !== (currentUser?.phoneNumber || "")) basicChanges.phoneNumber = data.phoneNumber;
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
      };
      if (profileData?._id) await updateSeekerProfile(seekerProfileData as any).unwrap();
      else await createProfile(seekerProfileData as any).unwrap();
    } catch (error: unknown) {
      const refused = Object.entries(apiFieldErrors(error));
      refused.forEach(([field, message]) => setError(profileField(field) as keyof ProfileFormValues, { message }));
      toast.error(refused[0] ? `Your profile is not saved. ${refused[0][1]}` : assetErrorMessage(error, "Your profile is not saved. Your changes are still here."));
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
    toast.success("Profile saved");
  };

  if (isFetching) return <TableLoading rows={6} />;
  if (isError) return <ErrorState title="Your profile could not be loaded" description="Check your connection and try again." onRetry={() => void refetch()} />;
  const strength = Number(profileData?.profileStrength) || 0;
  const save = () => { methods.clearErrors(); void handleSubmit(onSubmit, () => { toast.error("Your profile is not saved. Check the marked fields."); })(); };

  return (
    <FormProvider {...methods}>
      <div className="space-y-6">
        <PageHeader title="My profile" action={!editing && <Button onClick={toggleEdit}><Pencil />Edit profile</Button>}>What employers see when you apply.</PageHeader>
        <ProfileHeader editing={editing} currentUser={currentUser} headline={profileData?.designation} location={profileData?.userLocation} imagePreview={imageState.preview} onImageChange={handleImageChange} />
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">
            <BioSection editing={editing} bio={profileData?.aboutMe || ""} />
            <SkillsSection editing={editing} />
            <HistorySection kind="experience" editing={editing} />
            <ProjectsSection editing={editing} />
            <HistorySection kind="education" editing={editing} />
          </div>
          <aside className="min-w-0 space-y-6">
            {!editing && <DetailCard title="Profile strength"><div className="flex items-center justify-between text-sm"><span className="text-ink-soft">Complete</span><span className="font-semibold text-ink tabular-nums">{strength}%</span></div>
              <progress value={strength} max={100} aria-label="Profile completed" className="jh-progress mt-2" /><p className="mt-3 text-sm text-ink-soft">{strength < 100 ? "Your overview lists what is missing." : "Everything is filled in."}</p></DetailCard>}
            <ResumePortfolioSection editing={editing} profileData={profileData} />
            <LogisticsSection editing={editing} />
            <SocialLinksSection editing={editing} />
          </aside>
        </div>
        {editing && <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-end gap-2.5 rounded-2xl border border-line bg-white p-3 shadow-lg"><p className="mr-auto pl-2 text-sm text-ink-soft max-sm:hidden">Your changes are not saved yet.</p>
          <Button variant="outline" onClick={toggleEdit} disabled={isSaving}>Cancel</Button><Button onClick={save} loading={isSaving}>Save changes</Button></div>}
      </div>
    </FormProvider>
  );
};

export default JobSeekerProfile;
