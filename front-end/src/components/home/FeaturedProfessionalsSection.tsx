"use client";
import Link from "next/link";
import { MapPin } from "lucide-react";
import Avatar from "@/src/components/common/Avatar";
import Reveal from "@/src/components/motion/Reveal";
import { SectionHeading } from "@/src/components/public/PublicPage";
import { Badge } from "@/src/components/ui/badge";
import { buttonVariants } from "@/src/components/ui/button";
import { useGetAllSeekersQuery } from "@/src/redux/features/seeker/seekerApi";

interface PublicCandidate {
  _id: string; designation?: string; userLocation?: string; skills?: string[]; totalExperience?: string;
  userId?: { name?: string; image?: string };
}

/** People who chose to show their profile. Loaded in the browser on purpose, so that search engines do not list their names. */
export default function FeaturedProfessionalsSection() {
  const { data } = useGetAllSeekersQuery({ page: 1, limit: 4 }, { refetchOnMountOrArgChange: false });
  const people = ((data?.data?.seekers || []) as unknown as PublicCandidate[]).filter(({ userId }) => userId?.name).slice(0, 4);
  if (!people.length) return null;
  return (
    <section className="bg-canvas py-20 sm:py-28" aria-labelledby="people-heading">
      <div className="jh-container">
        <Reveal><SectionHeading id="people-heading" title="People open to work">New profiles from people who chose to be found.</SectionHeading></Reveal>
        <div className="jh-slider max-sm:-mx-4 max-sm:flex max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {people.map(({ _id, userId, designation, userLocation, skills, totalExperience }, index) => (
            <Reveal key={_id} delay={index * 80} className="h-full max-sm:w-64 max-sm:shrink-0 max-sm:snap-center"><article className="flex h-full flex-col items-center rounded-2xl border border-line bg-white p-6 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <Avatar name={userId?.name} src={userId?.image} className="size-16" />
              <h3 className="mt-4 max-w-full truncate font-semibold text-ink">{userId?.name}</h3>
              {designation && <p className="max-w-full truncate text-sm text-ink-soft">{designation}</p>}
              <p className="mt-2 flex max-w-full items-center gap-1 text-sm text-ink-soft">{userLocation && <><MapPin aria-hidden="true" className="size-4 shrink-0 text-gray-400" /><span className="truncate">{userLocation}</span></>}</p>
              {totalExperience && <p className="mt-1 text-sm text-ink-soft">{totalExperience} of experience</p>}
              {!!skills?.length && <ul aria-label="Skills" className="mt-4 mb-6 flex flex-wrap justify-center gap-1.5">{skills.slice(0, 3).map((skill) => <li key={skill}><Badge variant="secondary">{skill}</Badge></li>)}</ul>}
              <Link href={`/candidates/${_id}`} aria-label={`View the profile of ${userId?.name}`} className={buttonVariants({ variant: "outline", size: "sm", className: "mt-auto w-full" })}>View profile</Link>
            </article></Reveal>
          ))}
        </div>
        <div className="mt-10 text-center"><Link href="/candidates" className={buttonVariants({ variant: "link" })}>See all candidates</Link></div>
      </div>
    </section>
  );
}
