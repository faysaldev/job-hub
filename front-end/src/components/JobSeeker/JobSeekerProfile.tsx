"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm, FormProvider } from "react-hook-form";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Columns } from "@/src/components/public/blocks";
import { Button } from "@/src/components/ui/button";
import { useSeekerProfile } from "@/src/hooks/useSeekerProfile";
import { useUpdateProfileMutation } from "@/src/redux/features/user/userApi";
import { useUploadFileMutation } from "@/src/redux/features/assets/assetsApi";
import { assetErrorMessage } from "@/src/lib/assetUpload";
import { apiFieldErrors } from "@/src/lib/apiErrors";
import { confirmAction } from "@/src/lib/confirm";
import { profileField } from "@/src/lib/profileRules";
import { useAppSelector, useAppDispatch } from "@/src/redux/hooks";
import {
  selectCurrentUser,
  selectToken,
  setUser,
} from "@/src/redux/features/auth/authSlice";
import { toast } from "sonner";
import { ProfileFormValues } from "@/src/types";

import AboutYou from "./JobSeeker/ProfileHeader";
import SkillsSection from "./JobSeeker/Skillssection";
import HistorySection from "./JobSeeker/HistorySection";
import { FillFromResume, ResumeSection } from "./JobSeeker/Resumeportfoliosection";
import { LinksSection, LogisticsSection, ProjectsSection } from "./JobSeeker/LogisticsAndProjects";

const PROFILE = "/job-seeker/profile";

/** The form for the whole profile. The page to read it on is ProfileView. */
const JobSeekerProfile = () => {
  // True once the form holds the saved profile. From then on only the person changes it.
  const [editing, setEditing] = useState(false), [resumeName, setResumeName] = useState("");
  const router = useRouter();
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

  const { profile, loading, failed, saving, retry, save: saveProfile } = useSeekerProfile();
  const [updateUserBasicInfo, { isLoading: isUpdatingUser }] =
    useUpdateProfileMutation();

  const [uploadFile, { isLoading: isUploading }] = useUploadFileMutation();
  const isSaving = saving || isUpdatingUser || isUploading;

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

  const { handleSubmit, reset, setError, formState: { isDirty } } = methods;

  // Populate form once data arrives
  useEffect(() => {
    // Avoid wiping in-progress edits when a separate user/profile request refetches.
    if (editing || loading || failed || !currentUser) return;
    const data = profile;
    reset({
      name: currentUser?.name || "",
      phoneNumber: currentUser?.phoneNumber || "",
      headline: data?.designation || "",
      bio: data?.aboutMe || "",
      location: data?.userLocation || "",
      website: data?.portfolio || "",
      resume: data?.resume?.resumeLink || "",
      skills: data?.skills || [],
      totalExperience: data?.totalExperience || "",
      experienceLevel: (data?.experienceLevel || "") as ProfileFormValues["experienceLevel"],
      availability: (data?.availability || "") as ProfileFormValues["availability"],
      jobType: (data?.jobType || "") as ProfileFormValues["jobType"],
      socialProfiles: {
        linkedin: data?.socialProfiles?.linkedin || "",
        github: data?.socialProfiles?.github || "",
        twitter: data?.socialProfiles?.twitter || "",
      },
      recentProjects: (data?.recentProjects || []).map((project) => ({ project_name: project.project_name, description: project.description, live_url: project.live_url || "" })),
      experience:
        data?.workExperiences?.map((exp) => ({
          id: exp._id || crypto.randomUUID(),
          title: exp.position,
          company: exp.companyName,
          startDate: exp.durationFrom,
          endDate: exp.durationTo === "Present" ? "" : exp.durationTo,
          current: exp.durationTo === "Present",
          description: (exp.responsibilities || []).join("\n"),
        })) || [],
      education:
        data?.educations?.map((edu) => ({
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
    // eslint-disable-next-line react-hooks/set-state-in-effect -- The form is filled once, when the profile has arrived.
    setImageState({ file: null, preview: currentUser.image || null }); setResumeName(data?.resume?.resumeName || ""); setEditing(true);
  }, [profile, loading, failed, currentUser, reset, editing]);
  const unsaved = isDirty || !!imageState.file;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const handleImageChange = useCallback((file: File, preview: string) => {
    setImageState({ file, preview });
  }, []);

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
        resume: { resumeName: resumeName || "Resume", resumeLink: data.resume || "" },
        portfolio: data.website,
      };
      await saveProfile(seekerProfileData as Parameters<typeof saveProfile>[0]);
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
    toast.success("Profile saved");
    router.push(PROFILE);
  };

  if (failed) return <ErrorState title="Your profile could not be loaded" description="Check your connection and try again." onRetry={retry} />;
  if (!editing) return <TableLoading rows={6} />;
  const save = () => { methods.clearErrors(); void handleSubmit(onSubmit, () => { toast.error("Your profile is not saved. Check the marked fields."); })(); };
  const cancel = async () => { if (!unsaved || await confirmAction({ title: "Leave without saving?", description: "Your changes are lost.", confirmLabel: "Leave", danger: true })) router.push(PROFILE); };
  const buttons = <><Button variant="outline" onClick={() => void cancel()} disabled={isSaving}>Cancel</Button><Button onClick={save} loading={isSaving}>Save profile</Button></>;

  return <FormProvider {...methods}><div className="flex flex-col gap-6">
    <PageHeader title="Edit profile" action={<div className="flex flex-wrap gap-2.5">{buttons}</div>}>Changes show to employers as soon as you save.</PageHeader>
    <FillFromResume onName={setResumeName} />
    <Columns className="lg:grid-cols-[minmax(0,1fr)_300px]" main={<><AboutYou name={currentUser?.name} imagePreview={imageState.preview} onImageChange={handleImageChange} /><HistorySection kind="experience" /><ProjectsSection /><HistorySection kind="education" /></>}
      side={<><SkillsSection /><LinksSection /><LogisticsSection /><ResumeSection name={resumeName} /></>} />
    {/* The buttons at the top are far away by now. */}
    <div className="flex flex-wrap justify-end gap-2.5">{buttons}</div>
  </div></FormProvider>;
};

export default JobSeekerProfile;
