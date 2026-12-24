"use client";

import {
  FileText,
  MessageSquare,
  CalendarCheck,
  CheckCircle,
} from "lucide-react";

const steps = [
  {
    step: 1,
    icon: FileText,
    title: "Post or search",
    description:
      "Employers publish a job with its pay range. Candidates search, filter and save the ones they like.",
  },
  {
    step: 2,
    icon: MessageSquare,
    title: "Apply and talk",
    description:
      "Candidates apply with a resume. Both sides can then message each other directly.",
  },
  {
    step: 3,
    icon: CalendarCheck,
    title: "Interview",
    description:
      "Schedule interviews, share the details and keep every candidate up to date.",
  },
  {
    step: 4,
    icon: CheckCircle,
    title: "Send an offer",
    description:
      "Employers send a job offer, and candidates accept or decline it on JobHub.",
  },
];

export default function StepsSection() {
  return (
    <section className="bg-white py-16 sm:py-20 lg:py-24" aria-labelledby="collaboration-heading">
      <div className="jh-container">
        {/* Centered Heading */}
        <div className="mx-auto max-w-2xl text-center mb-14 sm:mb-16">
          <h2
            id="collaboration-heading"
            className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl md:text-4xl"
          >
            How it works
          </h2>
          <p className="mt-3 text-sm text-neutral-500 sm:text-base">
            From the first search to the job offer
          </p>
        </div>

        {/* 4 Steps Row with Connecting Line */}
        <div className="relative grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {/* Subtle horizontal connecting bar on desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-12 right-12 top-6 hidden h-0.5 bg-neutral-200 lg:block"
          />

          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative flex flex-col items-start rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs transition-all hover:border-sky-300 hover:shadow-md"
              >
                {/* Step Number Dot */}
                <div className="relative z-10 mb-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#0284c7] text-xs font-bold text-white shadow-xs">
                  {item.step}
                </div>

                {/* Step Icon */}
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-[#0284c7]">
                  <Icon size={20} />
                </div>

                {/* Title */}
                <h3 className="text-base font-bold text-neutral-900">
                  {item.title}
                </h3>

                {/* Description */}
                <p className="mt-2 text-xs leading-relaxed text-neutral-500">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
