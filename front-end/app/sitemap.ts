import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { sitemapJobs } from "@/src/lib/publicMetadata";
/** Public pages and open jobs. Candidate profiles are left out on purpose. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // Built on request: the API may be offline during the build. The job list itself is cached.
  const origin = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const paths = ["/", "/job", "/companies", "/salaries", "/events", "/candidates", "/how-it-works", "/employers", "/pricing", "/faq", "/about", "/contact", "/terms-of-service", "/cookie-policy"];
  const pages = paths.map((path): MetadataRoute.Sitemap[number] => ({
    url: new URL(path, origin).toString(),
    changeFrequency: path === "/job" ? "daily" : "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));
  const jobs = (await sitemapJobs()).map((job): MetadataRoute.Sitemap[number] => ({
    url: new URL(`/job/${job._id}`, origin).toString(), changeFrequency: "daily", priority: 0.8,
    ...(job.updatedAt ? { lastModified: job.updatedAt } : {}),
  }));
  return [...pages, ...jobs];
}
