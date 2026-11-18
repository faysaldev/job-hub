"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, MapPin, Star } from "lucide-react";
import { useGetAllSeekersQuery } from "@/src/redux/features/seeker/seekerApi";

interface Professional {
  id: string;
  name: string;
  role: string;
  location: string;
  image: string;
  rating: number;
  reviewsCount: number;
  hourlyRate: string;
  skills: string[];
}

const DEFAULT_FEATURED: Professional[] = [
  {
    id: "sarah-chen",
    name: "Sarah Chen",
    role: "Video Editor & Colorist",
    location: "San Francisco, CA",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80",
    rating: 4.9,
    reviewsCount: 124,
    hourlyRate: "$85/hr",
    skills: ["Premiere Pro", "DaVinci Resolve", "After Effects"],
  },
  {
    id: "marcus-johnson",
    name: "Marcus Johnson",
    role: "Lead Brand Designer",
    location: "New York, NY",
    image: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=600&q=80",
    rating: 5.0,
    reviewsCount: 98,
    hourlyRate: "$95/hr",
    skills: ["Brand Identity", "Figma", "Typography"],
  },
  {
    id: "emily-rodriguez",
    name: "Emily Rodriguez",
    role: "Senior UI/UX Designer",
    location: "Austin, TX",
    image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=600&q=80",
    rating: 4.8,
    reviewsCount: 76,
    hourlyRate: "$80/hr",
    skills: ["Design Systems", "User Research", "Figma"],
  },
  {
    id: "alex-park",
    name: "Alex Park",
    role: "Motion Graphics Specialist",
    location: "London, UK",
    image: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=600&q=80",
    rating: 4.9,
    reviewsCount: 112,
    hourlyRate: "$102/hr",
    skills: ["3D Animation", "Blender", "Cinema 4D"],
  },
];

export default function FeaturedProfessionalsSection() {
  const { data: seekersData } = useGetAllSeekersQuery(
    { page: 1, limit: 4 },
    { refetchOnMountOrArgChange: false }
  );

  const apiCandidates = seekersData?.data?.seekers || [];

  // Map API candidates or merge with high-fidelity defaults
  const professionals: Professional[] =
    apiCandidates.length >= 4
      ? apiCandidates.slice(0, 4).map((c: any, index: number) => ({
          id: c._id || DEFAULT_FEATURED[index].id,
          name: c.userId?.name || DEFAULT_FEATURED[index].name,
          role: c.designation || DEFAULT_FEATURED[index].role,
          location: c.userLocation || DEFAULT_FEATURED[index].location,
          image:
            c.userId?.image ||
            DEFAULT_FEATURED[index].image,
          rating: 4.9,
          reviewsCount: 50 + index * 24,
          hourlyRate: DEFAULT_FEATURED[index].hourlyRate,
          skills:
            c.skills && c.skills.length > 0
              ? c.skills.slice(0, 3)
              : DEFAULT_FEATURED[index].skills,
        }))
      : DEFAULT_FEATURED;

  return (
    <section className="bg-neutral-50/60 py-16 sm:py-20 lg:py-24 border-y border-neutral-200/60" aria-labelledby="featured-talent-heading">
      <div className="jh-container">
        {/* Section Header */}
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2
              id="featured-talent-heading"
              className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl md:text-4xl"
            >
              Featured Professionals
            </h2>
            <p className="mt-2 text-sm text-neutral-500 sm:text-base">
              Explore vetted and emerging talent available for your next project
            </p>
          </div>
          <Link
            href="/candidates"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0369a1] hover:text-[#0284c7] hover:underline"
          >
            View All <ArrowRight size={14} />
          </Link>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {professionals.map((item) => (
            <div
              key={item.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-neutral-200/80 bg-white p-3.5 shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-lg"
            >
              <div>
                {/* Photo with verified badge */}
                <div className="relative aspect-4/3 w-full overflow-hidden rounded-xl bg-neutral-100">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#0284c7] shadow-sm">
                    <CheckCircle2 size={16} className="fill-[#0284c7] text-white" />
                  </div>
                </div>

                {/* Profile Details */}
                <div className="mt-3.5 space-y-1">
                  <h3 className="font-bold text-neutral-900 group-hover:text-[#0284c7] transition-colors truncate">
                    {item.name}
                  </h3>
                  <p className="text-xs font-medium text-neutral-600 truncate">
                    {item.role}
                  </p>
                  <p className="flex items-center gap-1 text-[11px] text-neutral-600">
                    <MapPin size={11} className="shrink-0 text-neutral-500" />
                    <span className="truncate">{item.location}</span>
                  </p>
                </div>

                {/* Rating */}
                <div className="mt-2.5 flex items-center gap-1 text-xs">
                  <Star size={13} className="fill-amber-400 text-amber-400" />
                  <span className="font-bold text-neutral-900">{item.rating}</span>
                  <span className="text-[11px] text-neutral-600">
                    ({item.reviewsCount} reviews)
                  </span>
                </div>

                {/* Skills Chips */}
                <div className="mt-3 flex flex-wrap gap-1">
                  {item.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-neutral-100 bg-neutral-50 px-2 py-0.5 text-[10px] font-medium text-neutral-600"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Bottom Action Row */}
              <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3">
                <span className="text-sm font-extrabold text-neutral-900">
                  {item.hourlyRate}
                </span>
                <Link
                  href={item.id.startsWith("sarah") ? "/candidates" : `/candidates/${item.id}`}
                  className="inline-flex items-center justify-center rounded-xl bg-[#0369a1] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#0284c7]"
                >
                  Contact
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
