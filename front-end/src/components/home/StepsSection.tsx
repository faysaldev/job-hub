"use client";

import {
  FileText,
  MessageSquare,
  ShieldCheck,
  CheckCircle,
} from "lucide-react";

const steps = [
  {
    step: 1,
    icon: FileText,
    title: "Post a Job or Browse",
    description:
      "Share your project requirements or explore our curated directory of vetted talent.",
  },
  {
    step: 2,
    icon: MessageSquare,
    title: "Connect & Discuss",
    description:
      "Review portfolios, chat directly in real-time, and align on scope, milestones, and budget.",
  },
  {
    step: 3,
    icon: ShieldCheck,
    title: "Hire with Confidence",
    description:
      "Set milestone-based escrow payments and collaborate under transparent, secure agreements.",
  },
  {
    step: 4,
    icon: CheckCircle,
    title: "Collaborate & Deliver",
    description:
      "Track progress, give feedback, and release payment only when you are 100% satisfied.",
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
            How Collaboration Works
          </h2>
          <p className="mt-3 text-sm text-neutral-500 sm:text-base">
            From posting to final delivery, work seamlessly every step of the way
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
