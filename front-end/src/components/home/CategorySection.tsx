import Link from "next/link";
import { BriefcaseBusiness } from "lucide-react";
import type { JobCategory } from "@/src/lib/jobCategories";

/** Only categories that have open jobs right now, with their real counts. */
export default function CategorySection({ categories }: { categories: JobCategory[] }) {
  const open = categories.filter(({ count }) => count > 0).sort((a, b) => b.count - a.count).slice(0, 8);
  if (!open.length) return null;
  return (
    <section className="bg-white py-16 sm:py-20 lg:py-24" aria-labelledby="job-categories-heading">
      <div className="jh-container">
        <div className="mx-auto mb-12 max-w-2xl text-center sm:mb-16">
          <h2 id="job-categories-heading" className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl md:text-4xl">Browse by category</h2>
          <p className="mt-3 text-sm text-neutral-600 sm:text-base">Fields that are hiring right now</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3.5 sm:gap-5">
          {open.map(({ id, name, count }) => (
            <Link key={id} href={`/job?category=${encodeURIComponent(id)}`}
              className="group flex w-full flex-col items-start rounded-2xl border border-neutral-200/70 bg-white p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md sm:w-64">
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-sky-100 bg-sky-50 text-sky-700"><BriefcaseBusiness size={22} aria-hidden="true" /></span>
              <h3 className="text-sm font-bold text-neutral-900 group-hover:text-[#0369a1] sm:text-base">{name}</h3>
              <p className="mt-1 text-xs font-medium text-neutral-600">{count.toLocaleString("en-US")} open {count === 1 ? "job" : "jobs"}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
