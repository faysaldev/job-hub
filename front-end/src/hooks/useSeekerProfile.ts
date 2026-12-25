"use client";
import { useCreateSeekerProfileMutation, useGetSeekerProfileQuery, useUpdateSeekerProfileMutation } from "@/src/redux/features/seeker/seekerApi";
import type { JobSeekerProfile } from "@/src/types";

export interface HiddenCompany { _id: string; companyName?: string; companyLogo?: string; companyLocation?: string }
export interface Privacy { profileVisibility: "private" | "public"; searchable: boolean; allowContact: boolean; openToOffers: boolean; hiddenFrom?: HiddenCompany[] }
export interface Preferences { expectedSalaryMin?: number; expectedSalaryMax?: number; expectedSalaryCurrency?: string; locations?: string[]; willingToRelocate?: boolean }
export interface OwnProfile {
  _id: string; userId?: { _id: string; name?: string; email?: string; image?: string; phoneNumber?: string }; userLocation?: string; designation?: string; aboutMe?: string; skills?: string[]; totalExperience?: string;
  experienceLevel?: string; availability?: string; jobType?: string; recentProjects?: Array<{ _id?: string; project_name: string; description: string; live_url?: string }>;
  workExperiences?: Array<{ _id?: string; position: string; companyName: string; durationFrom: string; durationTo: string; responsibilities?: string[] }>; educations?: Array<{ _id?: string; school: string; degree: string; year: string }>;
  resume?: { resumeName?: string; resumeLink?: string }; portfolio?: string; socialProfiles?: Partial<Record<"linkedin" | "github" | "twitter", string>>; profileStrength?: number;
  badges?: Array<{ skill: string; testId: string; earnedAt: string }>; privacy?: Partial<Privacy>; preferences?: Preferences;
}
type Changes = Omit<Partial<OwnProfile>, "privacy"> & { privacy?: Omit<Partial<Privacy>, "hiddenFrom"> & { hiddenFrom?: string[] } };

/** The signed-in person's own profile. Saving works before there is one, too: the first change makes it. */
export function useSeekerProfile() {
  const { data, isLoading, error, isFetching, refetch } = useGetSeekerProfileQuery();
  const [update, updating] = useUpdateSeekerProfileMutation(), [create, creating] = useCreateSeekerProfileMutation();
  const missing = (error as { status?: unknown } | undefined)?.status === 404;
  const profile = missing ? undefined : (data as unknown as { data?: OwnProfile } | undefined)?.data;
  return { profile, missing, loading: isLoading, fetching: isFetching, failed: !!error && !missing, saving: updating.isLoading || creating.isLoading, retry: () => void refetch(),
    save: (changes: Changes) => { const body = changes as unknown as Partial<JobSeekerProfile>; return (missing ? create(body) : update(body)).unwrap(); } };
}
