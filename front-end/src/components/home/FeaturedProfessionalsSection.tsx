"use client";

import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { useGetAllSeekersQuery } from "@/src/redux/features/seeker/seekerApi";

interface PublicCandidate {
  _id: string; designation?: string; userLocation?: string; skills?: string[]; totalExperience?: string;
  userId?: { name?: string; image?: string };
}

/** People who chose to show their profile. Without any, the section is left out. */
export default function FeaturedProfessionalsSection() {
  const { data } = useGetAllSeekersQuery({ page: 1, limit: 4 }, { refetchOnMountOrArgChange: false });
  const people = ((data?.data?.seekers || []) as unknown as PublicCandidate[]).filter(({ userId }) => userId?.name).slice(0, 4);
  if (!people.length) return null;

  return (
    <section className="border-y border-neutral-200/60 bg-neutral-50/60 py-16 sm:py-20 lg:py-24" aria-labelledby="featured-talent-heading">
      <div className="jh-container">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 id="featured-talent-heading" className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl md:text-4xl">New on JobHub</h2>
            <p className="mt-2 text-sm text-neutral-600 sm:text-base">Candidates who recently joined and chose to share their profile</p>
          </div>
          <Link href="/candidates" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0369a1] hover:underline">View all <ArrowRight size={14} aria-hidden="true" /></Link>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {people.map(({ _id, userId, designation, userLocation, skills, totalExperience }) => (
            <article key={_id} className="flex flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-2xs">
              <div>
                {userId?.image
                  ? <img src={userId.image} alt="" loading="lazy" className="h-14 w-14 rounded-full object-cover" />
                  : <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-full bg-sky-100 text-lg font-bold text-sky-800">{userId!.name!.charAt(0).toUpperCase()}</span>}
                <h3 className="mt-3.5 truncate font-bold text-neutral-900">{userId!.name}</h3>
                {designation && <p className="truncate text-sm text-neutral-600">{designation}</p>}
                {userLocation && <p className="mt-1 flex items-center gap-1 text-xs text-neutral-600"><MapPin size={12} className="shrink-0" aria-hidden="true" /><span className="truncate">{userLocation}</span></p>}
                {totalExperience && <p className="mt-1 text-xs text-neutral-600">{totalExperience} of experience</p>}
                {!!skills?.length && <ul aria-label="Skills" className="mt-3 flex flex-wrap gap-1">
                  {skills.slice(0, 3).map((skill) => <li key={skill} className="rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-700">{skill}</li>)}
                </ul>}
              </div>
              <Link href={`/candidates/${_id}`} aria-label={`View the profile of ${userId!.name}`}
                className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#0369a1] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#075985]">View profile</Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
