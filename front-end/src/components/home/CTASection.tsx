"use client";

import Link from "next/link";
import { ArrowRight, Briefcase, UserCheck } from "lucide-react";

export default function CTASection() {
  return (
    <section className="bg-white py-16 sm:py-20 lg:py-24" aria-labelledby="cta-heading">
      <div className="jh-container">
        {/* Blue Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#0284c7] px-6 py-12 text-center text-white shadow-xl shadow-sky-600/20 sm:px-12 sm:py-16 lg:py-20">
          {/* Ambient Glow */}
          <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-sky-300/20 blur-3xl" />

          <div className="relative z-10 mx-auto max-w-2xl">
            <h2
              id="cta-heading"
              className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl"
            >
              Ready to Build Your Team?
            </h2>
            <p className="mt-4 text-sm text-sky-100 sm:text-base">
              Join thousands of creators and businesses collaborating on amazing projects.
            </p>
          </div>

          {/* 2 White Action Cards */}
          <div className="relative z-10 mx-auto mt-10 grid max-w-3xl grid-cols-1 gap-6 sm:grid-cols-2">
            {/* Card 1: For Employers */}
            <div className="flex flex-col justify-between rounded-2xl bg-white p-7 text-left text-neutral-900 shadow-md transition-transform hover:-translate-y-1">
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-[#0284c7]">
                  <Briefcase size={22} />
                </div>
                <h3 className="mt-4 text-lg font-bold text-neutral-900">
                  I'm Hiring
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-neutral-500">
                  Find vetted talent for full-time roles, contracts, or freelance projects.
                </p>
              </div>

              <Link
                href="/recruiter/create-job"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0369a1] py-3 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition-colors hover:bg-[#0284c7]"
              >
                Post a Job <ArrowRight size={14} />
              </Link>
            </div>

            {/* Card 2: For Candidates */}
            <div className="flex flex-col justify-between rounded-2xl bg-white p-7 text-left text-neutral-900 shadow-md transition-transform hover:-translate-y-1">
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-100 text-neutral-900">
                  <UserCheck size={22} />
                </div>
                <h3 className="mt-4 text-lg font-bold text-neutral-900">
                  I'm a Professional
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-neutral-500">
                  Showcase your portfolio, discover top companies, and grow your career.
                </p>
              </div>

              <Link
                href="/auth"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition-colors hover:bg-black"
              >
                Apply as Talent <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
