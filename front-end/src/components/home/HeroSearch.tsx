"use client";
import { useRouter } from "next/navigation";
import SearchSection from "@/src/components/jobs/SearchSection";
import { changeSearch, readSearch, searchPath } from "@/src/lib/jobSearch";

const EMPTY = readSearch(new URLSearchParams());
/** The search bar of the job list, on the front page. */
export default function HeroSearch() {
  const router = useRouter();
  return <SearchSection search={EMPTY} onChange={(change) => router.push(searchPath(changeSearch(EMPTY, change)))} />;
}
