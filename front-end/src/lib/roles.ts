const HOME: Record<string, string> = { recruiter: "/recruiter", seeker: "/job-seeker", admin: "/admin" };
const LABEL: Record<string, string> = { recruiter: "Recruiter", seeker: "Candidate", admin: "Administrator" };

/** Where each kind of account works. */
export const homeFor = (role?: string) => HOME[role || ""] || "/";
export const roleLabel = (role?: string) => LABEL[role || ""] || "Member";
