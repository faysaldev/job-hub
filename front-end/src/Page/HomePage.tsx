import PublicPage from "@/src/components/public/PublicPage";
import HeroSection from "@/src/components/home/HeroSection";
import JobsSection from "@/src/components/home/JobsSection";
import CategorySection from "@/src/components/home/CategorySection";
import TopCompaniesSection from "@/src/components/home/TopCompaniesSection";
import StepsSection from "@/src/components/home/StepsSection";
import FeaturedProfessionalsSection from "@/src/components/home/FeaturedProfessionalsSection";
import ReviewsSection from "@/src/components/home/ReviewsSection";
import WaysSection from "@/src/components/home/WaysSection";
import QuestionsSection from "@/src/components/home/QuestionsSection";
import ClosingBanner from "@/src/components/public/ClosingBanner";
import RetryNotice from "@/src/components/public/RetryNotice";
import WordReveal from "@/src/components/motion/WordReveal";
import { jobCategories } from "@/src/lib/jobCategories";
import type { DiscoveryPayload } from "@/src/redux/features/generals/generalsApi";

/** Built on the server from live figures. Sections without real content are left out. */
export default function HomePage({ discovery }: { discovery: DiscoveryPayload | null }) {
  const count = new Map(discovery?.categoryStats.map((stat) => [stat.category, stat.count]));
  const categories = jobCategories.map(({ id, name }) => ({ id, name, count: count.get(id) ?? 0 })).sort((a, b) => b.count - a.count);
  const jobs = discovery?.topJobs ?? [];
  return (
    <PublicPage>
      <HeroSection jobs={jobs} categories={categories} companies={discovery?.companies ?? []} totals={discovery?.totals} />
      {!discovery && <RetryNotice>Open jobs could not be loaded. The rest of the site still works.</RetryNotice>}
      {jobs.length > 0 && <JobsSection jobs={jobs} categories={categories.filter((category) => category.count > 0)} total={discovery?.totals.jobs ?? 0} />}
      {discovery && <CategorySection categories={categories} />}
      <TopCompaniesSection companies={discovery?.companies ?? []} />
      <StepsSection joined={!!discovery?.companies?.length} />
      <section aria-label="Our promise" className="bg-white py-24 sm:py-32"><div className="jh-container">
        <WordReveal className="mx-auto max-w-4xl text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl sm:leading-[1.2]">You should know what a job pays before you apply, and hear where you stand after you do.</WordReveal>
      </div></section>
      <FeaturedProfessionalsSection />
      <ReviewsSection reviews={discovery?.reviews ?? []} />
      <WaysSection />
      <QuestionsSection />
      <ClosingBanner />
    </PublicPage>
  );
}
