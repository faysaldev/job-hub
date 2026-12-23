import type { ProfileFormValues } from "@/src/types";

export interface ResumeSuggestions {
  designation?: string; aboutMe?: string; userLocation?: string; phoneNumber?: string; portfolio?: string; totalExperience?: string;
  experienceLevel?: Exclude<ProfileFormValues["experienceLevel"], "">;
  socialProfiles?: Partial<ProfileFormValues["socialProfiles"]>;
  skills: string[];
  workExperiences: Array<{ position: string; companyName: string; durationFrom: string; durationTo: string; responsibilities: string[] }>;
  educations: Array<{ school: string; degree: string; year: string }>;
}

/** Fills only what is still empty, so nothing the person wrote is replaced; skills are added to the existing ones. */
export const mergeResume = (form: ProfileFormValues, found: ResumeSuggestions, newId: () => string) => {
  const changes: Partial<ProfileFormValues> = {};
  const filled: string[] = [];
  const fill = <K extends Exclude<keyof ProfileFormValues, "socialProfiles">>(key: K, value: ProfileFormValues[K] | undefined, label: string) => {
    const current = form[key];
    if (!value || value.length === 0 || (Array.isArray(current) ? current.length : String(current ?? "").trim())) return;
    changes[key] = value;
    filled.push(label);
  };
  fill("headline", found.designation, "headline");
  fill("bio", found.aboutMe, "summary");
  fill("location", found.userLocation, "location");
  fill("phoneNumber", found.phoneNumber, "phone number");
  fill("website", found.portfolio, "website");
  fill("totalExperience", found.totalExperience, "years of experience");
  fill("experienceLevel", found.experienceLevel, "seniority");
  const has = new Set((form.skills || []).map((skill) => skill.toLowerCase()));
  const added = found.skills.filter((skill) => !has.has(skill.toLowerCase()));
  if (added.length) {
    changes.skills = [...(form.skills || []), ...added];
    filled.push(`${added.length} skill${added.length === 1 ? "" : "s"}`);
  }
  const social = { ...form.socialProfiles };
  let links = 0;
  for (const site of ["linkedin", "github", "twitter"] as const) if (!social[site] && found.socialProfiles?.[site]) {
    social[site] = found.socialProfiles[site]!;
    links++;
  }
  if (links) { changes.socialProfiles = social; filled.push(`${links} profile link${links === 1 ? "" : "s"}`); }
  fill("experience", found.workExperiences.map((job) => ({ id: newId(), title: job.position, company: job.companyName, startDate: job.durationFrom,
    endDate: job.durationTo === "Present" ? "" : job.durationTo, current: job.durationTo === "Present", description: job.responsibilities[0] || "" })), "work history");
  fill("education", found.educations.map(({ school, degree, year }) => {
    const [start, end] = year.split(" - ");
    return { id: newId(), institution: school, degree, startDate: start, endDate: end === "Present" ? "" : end || "", current: end === "Present" };
  }), "education");
  return { changes, filled };
};
