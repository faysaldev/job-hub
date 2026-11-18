"use client";

import { Star, Quote } from "lucide-react";

const stories = [
  {
    rating: 5,
    quote:
      "JobHub completely transformed how we source creative talent. We hired an incredible motion designer within 48 hours who leveled up our entire product launch.",
    name: "David Kim",
    role: "Founder & CEO, StudioNord",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
  },
  {
    rating: 5,
    quote:
      "The vetting process and direct messaging are phenomenal. I found a dedicated video editor who has become an indispensable extension of our media team.",
    name: "Jessica Taylor",
    role: "Head of Content, Veloce Media",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
  },
  {
    rating: 5,
    quote:
      "As a freelance designer, this platform gave me consistent, high-paying clients with guaranteed milestone escrow payments and zero friction.",
    name: "Elena Rostova",
    role: "Senior Brand Designer",
    image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80",
  },
];

export default function TestimonialsSection() {
  return (
    <section className="bg-white py-16 sm:py-20 lg:py-24" aria-labelledby="success-stories-heading">
      <div className="jh-container">
        {/* Centered Heading */}
        <div className="mx-auto max-w-2xl text-center mb-14">
          <h2
            id="success-stories-heading"
            className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl md:text-4xl"
          >
            Creator Success Stories
          </h2>
          <p className="mt-3 text-sm text-neutral-500 sm:text-base">
            Hear from creators and businesses who found their dream match
          </p>
        </div>

        {/* 3 Review Cards */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {stories.map((item) => (
            <div
              key={item.name}
              className="flex flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs transition-all hover:border-sky-300 hover:shadow-md"
            >
              <div>
                {/* 5 Stars */}
                <div className="flex items-center gap-1">
                  {[...Array(item.rating)].map((_, i) => (
                    <Star
                      key={i}
                      size={15}
                      className="fill-amber-400 text-amber-400"
                    />
                  ))}
                </div>

                {/* Quote Icon */}
                <div className="mt-4 text-sky-400">
                  <Quote size={24} className="rotate-180 opacity-70" />
                </div>

                {/* Quote Text */}
                <p className="mt-2 text-xs leading-relaxed text-neutral-700 sm:text-sm">
                  "{item.quote}"
                </p>
              </div>

              {/* Author row */}
              <div className="mt-6 flex items-center gap-3 border-t border-neutral-100 pt-4">
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="h-10 w-10 rounded-full object-cover border border-neutral-200"
                />
                <div>
                  <h3 className="text-xs font-bold text-neutral-900 sm:text-sm">
                    {item.name}
                  </h3>
                  <p className="text-[11px] text-neutral-500">{item.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
