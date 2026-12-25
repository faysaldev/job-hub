"use client";
import { useState } from "react";
import Link from "next/link";
import JobTile from "@/src/components/jobs/JobTile";
import Reveal from "@/src/components/motion/Reveal";
import { SectionHeading } from "@/src/components/public/PublicPage";
import { Button, buttonVariants } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import type { CategoryCount } from "@/src/components/home/HeroSection";
import { useGetJobsQuery } from "@/src/redux/features/jobs/jobsApi";
import type { DiscoveryJob } from "@/src/redux/features/generals/generalsApi";

/** The newest jobs come with the page. Choosing a field loads that field's newest. */
export default function JobsSection({ jobs, categories, total }: { jobs: DiscoveryJob[]; categories: CategoryCount[]; total: number }) {
  const [category, setCategory] = useState("");
  const { currentData, isFetching, isError, refetch } = useGetJobsQuery({ category, limit: 6 }, { skip: !category });
  const shown = category ? ((currentData?.data?.jobs ?? []) as unknown as DiscoveryJob[]).slice(0, 6) : jobs;
  const tabs = [{ id: "", name: "Newest" }, ...categories.slice(0, 7)];
  return (
    <section className="bg-white py-20 sm:py-28" aria-labelledby="latest-jobs-heading">
      <div className="jh-container">
        <Reveal><SectionHeading id="latest-jobs-heading" title="Jobs you can apply for today" className="mb-8">Pick a field to see its newest jobs.</SectionHeading></Reveal>
        <div role="group" aria-label="Field" className="mb-10 flex flex-wrap justify-center gap-2">
          {tabs.map(({ id, name }) => <Button key={id} type="button" size="sm" variant={category === id ? "brand" : "outline"} aria-pressed={category === id} onClick={() => setCategory(id)}>{name}</Button>)}
        </div>
        <div aria-live="polite" aria-busy={isFetching}>
          {category && isFetching && !currentData ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-64" />)}</div>
            : category && isError ? <p role="alert" className="text-center text-sm text-ink-soft">These jobs could not be loaded. <button type="button" className="font-semibold text-brand underline" onClick={() => void refetch()}>Try again</button></p>
              : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{shown.map((job, index) => <Reveal key={job._id} delay={index % 3 * 80}><JobTile job={job} /></Reveal>)}</div>}
        </div>
        <div className="mt-10 text-center"><Link href={category ? `/job?category=${encodeURIComponent(category)}` : "/job"} className={buttonVariants({ variant: "outline" })}>{category ? "See more of these jobs" : total === 1 ? "See the open job" : `See all ${total.toLocaleString("en-US")} jobs`}</Link></div>
      </div>
    </section>
  );
}
