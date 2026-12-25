import Link from "next/link";
import PublicPage from "@/src/components/public/PublicPage";
import HeroSection from "@/src/components/home/HeroSection";
import CategorySection from "@/src/components/home/CategorySection";
import EmployersSection from "@/src/components/home/EmployersSection";
import PaySection from "@/src/components/home/PaySection";
import StorySection from "@/src/components/home/StorySection";
import QuestionsSection from "@/src/components/home/QuestionsSection";
import JobTile, { tileGrid } from "@/src/components/jobs/JobTile";
import Reveal from "@/src/components/motion/Reveal";
import { Band, BandHead } from "@/src/components/public/blocks";
import ClosingBanner from "@/src/components/public/ClosingBanner";
import CompanyTile from "@/src/components/public/CompanyTile";
import RetryNotice from "@/src/components/public/RetryNotice";
import { buttonVariants } from "@/src/components/ui/button";
import { jobCategories } from "@/src/lib/jobCategories";
import type { DiscoveryPayload } from "@/src/redux/features/generals/generalsApi";

/** Built on the server from live figures. Sections without real content are left out. */
export default function HomePage({ discovery }: { discovery: DiscoveryPayload | null }) {
  const count = new Map(discovery?.categoryStats.map((stat) => [stat.category, stat.count]));
  const categories = jobCategories.map(({ id, name }) => ({ id, name, count: count.get(id) ?? 0 })).sort((a, b) => b.count - a.count);
  const jobs = discovery?.topJobs ?? [], companies = (discovery?.companies ?? []).slice(0, 3), all = buttonVariants({ variant: "outline" });
  return (
    <PublicPage className="bg-canvas">
      <HeroSection />
      {!discovery && <RetryNotice>Open jobs could not be loaded. The rest of the site still works.</RetryNotice>}
      {jobs.length > 0 && <Band labelledBy="jobs-heading"><BandHead id="jobs-heading" title="New this week" action={<Link href="/job" className={all}>See all jobs</Link>}>Every job shows its pay range.</BandHead>
        <Reveal><ul className={tileGrid}>{jobs.map((job) => <li key={job._id}><JobTile job={job} /></li>)}</ul></Reveal></Band>}
      {discovery && <CategorySection categories={categories} />}
      <PaySection field={categories.find((category) => category.count > 0)} />
      <StorySection />
      {companies.length > 0 && <Band labelledBy="companies-heading"><BandHead id="companies-heading" title="Companies that are hiring" action={<Link href="/companies" className={all}>See all companies</Link>} />
        <Reveal><ul className={tileGrid}>{companies.map((company) => <li key={company._id}><CompanyTile company={company} /></li>)}</ul></Reveal></Band>}
      <EmployersSection />
      <QuestionsSection />
      <ClosingBanner />
    </PublicPage>
  );
}
