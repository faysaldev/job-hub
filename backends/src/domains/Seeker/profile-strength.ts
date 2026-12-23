import type { ISeeker } from "./seeker.model";

/** Completeness score, 0-100. Same weights as the profile editor in the web app.
 * Calculated when read, so it can never go stale (the photo lives on the user account). */
export const profileStrength = (seeker: Partial<ISeeker> | null | undefined, image?: string | null): number => {
  let score = image ? 10 : 0;
  if (!seeker) return score;
  if (seeker.designation) score += 5;
  if (seeker.aboutMe) score += 10;
  if (seeker.userLocation) score += 5;
  if (seeker.skills?.length) score += 15;
  if (seeker.workExperiences?.length) score += 15;
  if (seeker.educations?.length) score += 10;
  if (seeker.recentProjects?.length) score += 15;
  if (seeker.resume?.resumeLink) score += 5;
  if (seeker.portfolio) score += 5;
  const social = seeker.socialProfiles;
  if (social?.linkedin || social?.github || social?.twitter) score += 5;
  return Math.min(score, 100);
};
