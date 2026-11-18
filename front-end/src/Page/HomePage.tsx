"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/src/components/common/Header";
import Footer from "@/src/components/common/Footer";
import { jobCategories } from "@/src/lib/jobCategories";
import { useGetDiscoveryQuery } from "@/src/redux/features/generals/generalsApi";
import HeroSection from "@/src/components/home/HeroSection";
import CategorySection from "@/src/components/home/CategorySection";
import FeaturedProfessionalsSection from "@/src/components/home/FeaturedProfessionalsSection";
import StepsSection from "@/src/components/home/StepsSection";
import WhySection from "@/src/components/home/WhySection";
import TestimonialsSection from "@/src/components/home/TestimonialsSection";
import LatestJobsSection from "@/src/components/home/LatestJobsSection";
import CTASection from "@/src/components/home/CTASection";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { PageLoading } from "@/src/components/feedback/LoadingStates";

export default function HomePage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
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
  const totalCategoryJobs = categories.reduce(
    (sum, category) => sum + category.count,
    0
  );

  const handleSearch = (params?: { query?: string; location?: string } | string) => {
    if (typeof params === "string") {
      const value = params.trim();
      router.push(value ? `/job?s=${encodeURIComponent(value)}` : "/job");
      return;
    }
    const query = params?.query?.trim() || searchQuery.trim();
    const location = params?.location?.trim();
    const searchParams = new URLSearchParams();
    if (query) searchParams.set("s", query);
    if (location && location !== "All Countries") searchParams.set("location", location);
    const queryString = searchParams.toString();
    router.push(queryString ? `/job?${queryString}` : "/job");
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900 selection:bg-sky-100 selection:text-sky-900">
      <Header />
      <main id="main-content" className="space-y-0">
        {/* 1. Hero Section matching reference image */}
        <HeroSection
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onSearch={handleSearch}
          onTrendingClick={(term) => handleSearch(term)}
          heroJobs={jobs.slice(0, 3)}
          isLoading={isLoading}
          totalCategoryJobs={totalCategoryJobs}
        />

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
            <PageLoading heading="Loading curated talent & positions" cards={4} />
          </div>
        )}

        {/* 2. Browse by Talent Category */}
        <CategorySection categories={categories} />

        {/* 3. Featured Professionals */}
        <FeaturedProfessionalsSection />

        {/* 4. Latest Featured Opportunities from connected API */}
        {jobs.length > 0 && <LatestJobsSection jobs={jobs} />}

        {/* 5. How Collaboration Works (4 Steps) */}
        <StepsSection />

        {/* 6. Trust & Safety First (4 Features + 3 Stats) */}
        <WhySection />

        {/* 7. Creator Success Stories (Testimonials) */}
        <TestimonialsSection />

        {/* 8. Call to Action Banner (Ready to Build Your Team?) */}
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
