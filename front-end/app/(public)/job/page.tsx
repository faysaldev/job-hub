import JobsClient from "@/src/Page/Jobs/JobsPage";
import { readSearch, searchPath, searchRequest } from "@/src/lib/jobSearch";
import { publicData } from "@/src/lib/publicMetadata";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Find jobs",
  description: "Browse available job openings and filter by skills, location, work arrangement and experience level.",
  alternates: { canonical: "/job" },
};
export default async function JobsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const asked = await searchParams, search = { ...readSearch({ get: (name) => [asked[name]].flat()[0] ?? null }), page: 1 };
  const query = new URLSearchParams(Object.entries(searchRequest(search)).flatMap(([name, value]) => value === undefined ? [] : [[name, String(value)]]));
  const data = await publicData("job?" + query, 30);
  // No loading boundary here: React would send the loading boxes first and the jobs only to browsers with scripts.
  return <JobsClient first={data ? { key: searchPath(search), data } : undefined} />;
}
