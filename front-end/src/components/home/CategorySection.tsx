"use client";

import Link from "next/link";
import {
  Video,
  Palette,
  Camera,
  Flame,
  PenTool,
  Headphones,
  Code2,
  Sparkles,
} from "lucide-react";
import type { JobCategory } from "@/src/lib/jobCategories";

interface CategorySectionProps {
  categories?: JobCategory[];
}

const TALENT_CATEGORIES = [
  {
    id: "video-editors",
    name: "Video Editors",
    icon: Video,
    bg: "bg-sky-50 text-sky-600 border-sky-100/60",
    defaultCount: "1,200+ Available",
    searchKey: "video",
  },
  {
    id: "graphic-designers",
    name: "Graphic Designers",
    icon: Palette,
    bg: "bg-purple-50 text-purple-600 border-purple-100/60",
    defaultCount: "850+ Available",
    searchKey: "design",
  },
  {
    id: "photographers",
    name: "Photographers",
    icon: Camera,
    bg: "bg-pink-50 text-pink-600 border-pink-100/60",
    defaultCount: "640+ Available",
    searchKey: "photo",
  },
  {
    id: "social-media",
    name: "Social Media",
    icon: Flame,
    bg: "bg-orange-50 text-orange-600 border-orange-100/60",
    defaultCount: "920+ Available",
    searchKey: "marketing",
  },
  {
    id: "content-writers",
    name: "Content Writers",
    icon: PenTool,
    bg: "bg-emerald-50 text-emerald-600 border-emerald-100/60",
    defaultCount: "1,100+ Available",
    searchKey: "writing",
  },
  {
    id: "audio-engineers",
    name: "Audio Engineers",
    icon: Headphones,
    bg: "bg-indigo-50 text-indigo-600 border-indigo-100/60",
    defaultCount: "430+ Available",
    searchKey: "audio",
  },
  {
    id: "web-developers",
    name: "Web Developers",
    icon: Code2,
    bg: "bg-cyan-50 text-cyan-600 border-cyan-100/60",
    defaultCount: "1,500+ Available",
    searchKey: "developer",
  },
  {
    id: "illustrators",
    name: "Illustrators",
    icon: Sparkles,
    bg: "bg-rose-50 text-rose-600 border-rose-100/60",
    defaultCount: "510+ Available",
    searchKey: "art",
  },
];

export default function CategorySection({ categories }: CategorySectionProps) {
  return (
    <section className="bg-white py-16 sm:py-20 lg:py-24" aria-labelledby="talent-categories-heading">
      <div className="jh-container">
        {/* Centered Heading */}
        <div className="mx-auto max-w-2xl text-center mb-12 sm:mb-16">
          <h2
            id="talent-categories-heading"
            className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl md:text-4xl"
          >
            Browse by Talent Category
          </h2>
          <p className="mt-3 text-sm text-neutral-500 sm:text-base">
            Find the right professional for your creative projects
          </p>
        </div>

        {/* 4x2 Grid on Desktop / 2x4 on Mobile */}
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-4">
          {TALENT_CATEGORIES.map((item) => {
            const Icon = item.icon;
            // Match with live API category counts if available
            const matchedCategory = categories?.find(
              (c) =>
                c.id.toLowerCase().includes(item.searchKey) ||
                c.name.toLowerCase().includes(item.searchKey)
            );
            const displayCount =
              matchedCategory && matchedCategory.count > 0
                ? `${matchedCategory.count.toLocaleString()} Available`
                : item.defaultCount;

            return (
              <Link
                key={item.id}
                href={`/job?s=${encodeURIComponent(item.name)}`}
                className="group flex flex-col items-start rounded-2xl border border-neutral-200/70 bg-white p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md"
              >
                {/* Pastel Rounded Square Icon */}
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl border ${item.bg} mb-4 transition-transform group-hover:scale-105`}
                >
                  <Icon size={22} />
                </div>

                {/* Name */}
                <h3 className="text-sm font-bold text-neutral-900 transition-colors group-hover:text-[#0284c7] sm:text-base">
                  {item.name}
                </h3>

                {/* Count */}
                <p className="mt-1 text-xs font-medium text-neutral-500">
                  {displayCount}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
