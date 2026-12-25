import type { Metadata } from "next";
import Link from "next/link";
import PublicPage, { Mark, PageHero, SectionHeading } from "@/src/components/public/PublicPage";
import ClosingBanner from "@/src/components/public/ClosingBanner";
import { EMPLOYER_STEPS, SEEKER_STEPS, StepList } from "@/src/components/home/StepsSection";
import { buttonVariants } from "@/src/components/ui/button";

export const metadata: Metadata = { title: "How JobHub works", description: "The steps from creating a profile to an offer, and from posting a job to hiring someone.", alternates: { canonical: "/how-it-works" } };
export default function Page() {
  return (
    <PublicPage>
      <PageHero title={<>How <Mark>JobHub</Mark> works</>} actions={<><a href="#job-seekers" className={buttonVariants()}>I am looking for work</a><a href="#employers" className={buttonVariants({ variant: "outline" })}>I am hiring</a></>}>
        The same application, seen from both sides. Choose yours.</PageHero>
      <section id="job-seekers" aria-labelledby="seekers-heading" className="scroll-mt-20 bg-white py-20"><div className="jh-container"><SectionHeading id="seekers-heading" title="For job seekers">Free, from the first search to the offer.</SectionHeading><StepList steps={SEEKER_STEPS} /></div></section>
      <section id="employers" aria-labelledby="hiring-heading" className="scroll-mt-20 border-t border-line bg-white py-20"><div className="jh-container"><SectionHeading id="hiring-heading" title="For employers">Your first job is free to post. <Link href="/pricing" className="font-semibold text-brand hover:underline">See prices</Link></SectionHeading><StepList steps={EMPLOYER_STEPS} /></div></section>
      <ClosingBanner />
    </PublicPage>
  );
}
