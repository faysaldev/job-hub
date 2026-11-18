"use client";

import {
  ShieldCheck,
  CreditCard,
  FileCheck2,
  Headphones,
} from "lucide-react";

const features = [
  {
    icon: ShieldCheck,
    title: "Verified Professionals",
    description:
      "Every creative is vetted for skill, verified experience, and professional reliability.",
    color: "bg-sky-50 text-[#0284c7] border-sky-100",
  },
  {
    icon: CreditCard,
    title: "Secure Payments",
    description:
      "Funds are held safely in escrow and only released once you approve the completed work.",
    color: "bg-cyan-50 text-cyan-600 border-cyan-100",
  },
  {
    icon: FileCheck2,
    title: "Clear Contracts",
    description:
      "Standardized agreements with built-in intellectual property transfer and NDA protection.",
    color: "bg-purple-50 text-purple-600 border-purple-100",
  },
  {
    icon: Headphones,
    title: "24/7 Support",
    description:
      "Dedicated support team ready around the clock to keep your projects running smoothly.",
    color: "bg-emerald-50 text-emerald-600 border-emerald-100",
  },
];

const stats = [
  { value: "$12M+", label: "Paid to Talent" },
  { value: "98%", label: "Satisfaction Rate" },
  { value: "<24h", label: "Average Response Time" },
];

export default function WhySection() {
  return (
    <section className="bg-neutral-50/70 py-16 sm:py-20 lg:py-24 border-t border-neutral-200/60" aria-labelledby="trust-safety-heading">
      <div className="jh-container">
        {/* Centered Heading */}
        <div className="mx-auto max-w-2xl text-center mb-14">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-100 bg-white px-3.5 py-1 text-xs font-semibold text-[#0369a1] shadow-2xs">
            <ShieldCheck size={14} className="text-[#0369a1]" />
            <span>Trusted by 10,000+ Creatives</span>
          </div>

          <h2
            id="trust-safety-heading"
            className="mt-4 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl md:text-4xl"
          >
            Trust & Safety First
          </h2>
          <p className="mt-3 text-sm text-neutral-500 sm:text-base">
            Built for transparent and secure collaboration from first contact to final payout
          </p>
        </div>

        {/* 4 Feature Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col items-start rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs transition-all hover:border-neutral-300 hover:shadow-md"
              >
                <div
                  className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl border ${item.color}`}
                >
                  <Icon size={22} />
                </div>
                <h3 className="text-base font-bold text-neutral-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-neutral-500">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* 3 Metrics Row */}
        <div className="mt-14 rounded-2xl border border-neutral-200/80 bg-white p-8 shadow-xs">
          <div className="grid grid-cols-1 divide-y divide-neutral-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0 text-center">
            {stats.map((s, idx) => (
              <div key={s.label} className={idx > 0 ? "pt-6 sm:pt-0" : ""}>
                <p className="text-3xl font-extrabold text-[#0284c7] sm:text-4xl lg:text-5xl">
                  {s.value}
                </p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
