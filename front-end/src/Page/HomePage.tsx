"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import Header from "@/src/components/common/Header";
import Footer from "@/src/components/common/Footer";
import { jobCategories } from "@/src/lib/jobCategories";
import { readSearch, searchPath } from "@/src/lib/jobSearch";
import { useGetDiscoveryQuery } from "@/src/redux/features/generals/generalsApi";
import HeroSection from "@/src/components/home/HeroSection";
import CategorySection from "@/src/components/home/CategorySection";
import FeaturedProfessionalsSection from "@/src/components/home/FeaturedProfessionalsSection";
import StepsSection from "@/src/components/home/StepsSection";
import WhySection from "@/src/components/home/WhySection";
import LatestJobsSection from "@/src/components/home/LatestJobsSection";
import CTASection from "@/src/components/home/CTASection";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { PageLoading } from "@/src/components/feedback/LoadingStates";

export default function HomePage() {
  const router = useRouter();
  const { data: discovery, isLoading, isError, refetch } = useGetDiscoveryQuery();

  const categories = useMemo(
    () =>
      jobCategories.map((category) => ({
        ...category,
        count:
          discovery?.categoryStats.find((stat) => stat.category === category.id)
            ?.count ?? 0,
      })),
    [discovery]
  );

  const jobs = discovery?.topJobs ?? [];
  const handleSearch = (query: string, location: string) =>
    router.push(searchPath(readSearch(new URLSearchParams({ s: query, location }))));

  return (
    <div className="min-h-screen bg-white text-gray-900 selection:bg-brand-100 selection:text-brand-900">
      <Header />
      <main id="main-content" className="space-y-0">
        <HeroSection openJobs={discovery?.totals?.jobs ?? 0} categories={categories} onSearch={handleSearch} />

        {/* Error / Loading States for live discovery data */}
        {isError && (
          <div className="jh-container py-8">
            <ErrorState
              title="Job listings are temporarily unavailable"
              description="The rest of JobHub is fully available. Retry to load the latest opportunities."
              onRetry={() => {
                void refetch();
              }}
            />
          </div>
        )}

        {isLoading && (
          <div className="py-6">
            <PageLoading heading="Loading open jobs" cards={4} />
          </div>
        )}

        <CategorySection categories={categories} />

        <FeaturedProfessionalsSection />

        {jobs.length > 0 && <LatestJobsSection jobs={jobs} />}

        <StepsSection />

        <WhySection jobs={discovery?.totals?.jobs} companies={discovery?.totals?.companies} />

        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
