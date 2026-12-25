import PublicPage from "@/src/components/public/PublicPage";
import HeroSection from "@/src/components/home/HeroSection";
import JobsSection from "@/src/components/home/JobsSection";
import CategorySection from "@/src/components/home/CategorySection";
import TopCompaniesSection from "@/src/components/home/TopCompaniesSection";
import EmployersSection from "@/src/components/home/EmployersSection";
import LiveRows from "@/src/components/home/LiveRows";
import PaySection from "@/src/components/home/PaySection";
import StorySection from "@/src/components/home/StorySection";
import ToolsSection from "@/src/components/home/ToolsSection";
import FeaturedProfessionalsSection from "@/src/components/home/FeaturedProfessionalsSection";
import ReviewsSection from "@/src/components/home/ReviewsSection";
import QuestionsSection from "@/src/components/home/QuestionsSection";
import ClosingBanner from "@/src/components/public/ClosingBanner";
import RetryNotice from "@/src/components/public/RetryNotice";
import { jobCategories } from "@/src/lib/jobCategories";
import type { DiscoveryPayload } from "@/src/redux/features/generals/generalsApi";

/** Built on the server from live figures. Sections without real content are left out. */
export default function HomePage({ discovery }: { discovery: DiscoveryPayload | null }) {
  const count = new Map(discovery?.categoryStats.map((stat) => [stat.category, stat.count]));
  const categories = jobCategories.map(({ id, name }) => ({ id, name, count: count.get(id) ?? 0 })).sort((a, b) => b.count - a.count);
  const jobs = discovery?.topJobs ?? [];
  const open = categories.filter((category) => category.count > 0), places = discovery?.locations ?? [];
  return (
    <PublicPage>
      <HeroSection jobs={jobs} categories={categories} companies={discovery?.companies ?? []} totals={discovery?.totals} />
      {!discovery && <RetryNotice>Open jobs could not be loaded. The rest of the site still works.</RetryNotice>}
      {jobs.length > 0 && <LiveRows jobs={jobs} categories={open} places={places.slice(0, 8)} />}
      {jobs.length > 0 && <JobsSection jobs={jobs} categories={open} total={discovery?.totals.jobs ?? 0} />}
      {discovery && <CategorySection categories={categories} places={places} />}
      <PaySection categories={open} />
      <StorySection />
      <TopCompaniesSection companies={discovery?.companies ?? []} />
      <EmployersSection />
      <ToolsSection />
      <FeaturedProfessionalsSection />
      <ReviewsSection reviews={discovery?.reviews ?? []} />
      <QuestionsSection />
      <ClosingBanner />
    </PublicPage>
  );
}
