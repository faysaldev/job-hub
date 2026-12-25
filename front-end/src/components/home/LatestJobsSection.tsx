"use client";

import Link from "next/link";
import { ArrowRight, Building2, MapPin } from "lucide-react";
import { formatJobSalary } from "@/src/lib/jobPresentation";
import type { DiscoveryJob } from "@/src/redux/features/generals/generalsApi";

export default function LatestJobsSection({ jobs }: { jobs: DiscoveryJob[] }) {
  if (!jobs || jobs.length === 0) return null;

  return (
    <section className="bg-white py-16 sm:py-20 lg:py-24 border-t border-gray-200/60" aria-labelledby="latest-jobs-heading">
      <div className="jh-container">
        {/* Header */}
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2
              id="latest-jobs-heading"
              className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl md:text-4xl"
            >
              Latest jobs
            </h2>
            <p className="mt-2 text-sm text-gray-500 sm:text-base">
              The newest open jobs on JobHub
            </p>
          </div>
          <Link
            href="/job"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:text-brand hover:underline"
          >
            View All Jobs <ArrowRight size={14} />
          </Link>
        </div>

        {/* Jobs Grid */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {jobs.slice(0, 6).map((job) => (
            <Link
              key={job._id}
              href={`/job/${job._id}`}
              className="group flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-lg"
            >
              <div>
                <div className="flex items-start gap-3.5 mb-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-100 bg-gray-50 text-brand">
                    {job.company?.companyLogo ? (
                      <img
                        src={job.company.companyLogo}
                        alt={job.company.companyName || "Company logo"}
                        className="h-full w-full rounded-xl object-contain p-1"
                      />
                    ) : (
                      <Building2 size={20} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-1 text-base font-bold text-gray-900 transition-colors group-hover:text-brand">
                      {job.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs font-medium text-gray-500">
                      {job.company?.companyName || "Company name not given"}
                    </p>
                  </div>
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5">
                  {job.type && (
                    <span className="rounded-md border border-gray-100 bg-gray-50 px-2 py-0.5 text-xs font-medium text-gray-600">
                      {job.type}
                    </span>
                  )}
                  {job.locationType && (
                    <span className="rounded-md border border-brand-100 bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                      {job.locationType}
                    </span>
                  )}
                  {(job.salaryMin || job.salaryMax) && (
                    <span className="rounded-md border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                      {formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency)}
                    </span>
                  )}
                </div>
              </div>

              {/* Bottom Row */}
              <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-500">
                <span className="flex items-center gap-1 truncate max-w-[70%]">
                  <MapPin size={13} className="shrink-0 text-gray-400" />
                  <span className="truncate">{job.location || "Remote"}</span>
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-brand group-hover:underline">
                  Apply <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
