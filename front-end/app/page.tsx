import type { Metadata } from "next";
import { connection } from "next/server";
import HomePage from "@/src/Page/HomePage";
import { publicData } from "@/src/lib/publicMetadata";
import type { DiscoveryPayload } from "@/src/redux/features/generals/generalsApi";

export const metadata: Metadata = {
  title: { absolute: "JobHub | Find jobs and hire people" },
  description: "Search open jobs with the pay shown up front, apply, and follow every application. Employers can post jobs and manage hiring in one place.",
  alternates: { canonical: "/" },
  openGraph: { title: "JobHub | Find jobs and hire people", description: "Search open jobs with the pay shown up front, and follow every application." },
};
export default async function Home() {
  await connection(); // Built on request: the API may be offline during the build. Its answer is kept for a minute.
  return <HomePage discovery={await publicData<DiscoveryPayload>("generals/discovery")} />;
}
