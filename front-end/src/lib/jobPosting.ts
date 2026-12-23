import { countryFromLocation, countryName } from "./countries";

export interface PostedJob {
  _id: string; title?: string; description?: string; requirements?: string[]; responsibilities?: string[]; benefits?: string[];
  skills?: string[]; type?: string; location?: string; locationType?: string; country?: string; positions?: number;
  salaryMin?: number; salaryMax?: number; salaryPeriod?: string; salaryCurrency?: string;
  publishedAt?: string; createdAt?: string; applicationDeadline?: string;
  company?: { companyName?: string; companyLogo?: string; website?: string } | null;
}
const EMPLOYMENT: Record<string, string> = { "full-time": "FULL_TIME", "part-time": "PART_TIME", contract: "CONTRACTOR",
  freelance: "CONTRACTOR", internship: "INTERN" };
const UNIT: Record<string, string> = { hourly: "HOUR", daily: "DAY", weekly: "WEEK", monthly: "MONTH", yearly: "YEAR" };
const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const list = (title: string, items?: string[]) => items?.length ?
  `<p><strong>${title}</strong></p><ul>${items.map((item) => `<li>${escape(item)}</li>`).join("")}</ul>` : "";
const httpsUrl = (value?: string) => value && /^https?:\/\//i.test(value) ? value : undefined;

/** Google Jobs data for one listing (https://developers.google.com/search/docs/appearance/structured-data/job-posting).
 * Returns null when a field Google requires is missing: no data is better than data it reports as an error. */
export const jobPosting = (job: PostedJob, url: string): Record<string, unknown> | null => {
  const datePosted = job.publishedAt || job.createdAt;
  const country = job.country || countryFromLocation(job.location);
  if (!job.title || !job.description || !job.company?.companyName || !datePosted || !country) return null;
  const min = Number(job.salaryMin) || 0, max = Number(job.salaryMax) || 0;
  const unit = UNIT[job.salaryPeriod || "yearly"];
  const parts = (job.location || "").split(",").map((part) => part.trim()).filter(Boolean);
  const locality = (countryFromLocation(job.location) ? parts.slice(0, -1) : parts).join(", ");
  return {
    "@context": "https://schema.org", "@type": "JobPosting",
    title: job.title,
    description: `${job.description.split(/\n{2,}/).map((text) => `<p>${escape(text).replace(/\n/g, "<br>")}</p>`).join("")}` +
      list("Responsibilities", job.responsibilities) + list("Requirements", job.requirements) + list("Benefits", job.benefits),
    identifier: { "@type": "PropertyValue", name: job.company.companyName, value: job._id },
    url, datePosted,
    ...(job.applicationDeadline ? { validThrough: job.applicationDeadline } : {}),
    ...(job.type && EMPLOYMENT[job.type] ? { employmentType: EMPLOYMENT[job.type] } : {}),
    hiringOrganization: { "@type": "Organization", name: job.company.companyName,
      ...(httpsUrl(job.company.website) ? { sameAs: job.company.website } : {}), ...(httpsUrl(job.company.companyLogo) ? { logo: job.company.companyLogo } : {}) },
    ...(job.locationType === "remote" ? { jobLocationType: "TELECOMMUTE",
      applicantLocationRequirements: { "@type": "Country", name: countryName(country) } } :
      { jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", ...(locality ? { addressLocality: locality } : {}), addressCountry: country } } }),
    ...((min || max) && unit ? { baseSalary: { "@type": "MonetaryAmount", currency: job.salaryCurrency || "USD",
      value: { "@type": "QuantitativeValue", ...(min ? { minValue: min } : {}), ...(max ? { maxValue: max } : {}), unitText: unit } } } : {}),
    ...(job.skills?.length ? { skills: job.skills.join(", ") } : {}),
    ...(job.positions ? { totalJobOpenings: job.positions } : {}),
  };
};
/** Employers write this text, so "<" is escaped: it can never close the script tag it sits in. */
export const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");
