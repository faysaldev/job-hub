import { BadgeCheck, CalendarCheck, CircleDollarSign, Flag, ShieldCheck } from "lucide-react";

// Each of these is something JobHub does today. Do not add promises or figures the product cannot back up.
const features = [
  { icon: BadgeCheck, title: "Verified employers", description: "Companies marked as verified had their details checked by our team." },
  { icon: CircleDollarSign, title: "Pay shown up front", description: "Employers enter a pay range before a job can be published." },
  { icon: CalendarCheck, title: "Everything in one place", description: "Applications, messages, interviews and job offers stay together." },
  { icon: Flag, title: "Report a problem", description: "Report a job listing that looks wrong, and our team reviews it." },
];

export default function WhySection({ jobs = 0, companies = 0 }: { jobs?: number; companies?: number }) {
  return (
    <section className="border-t border-neutral-200/60 bg-neutral-50/70 py-16 sm:py-20 lg:py-24" aria-labelledby="trust-safety-heading">
      <div className="jh-container">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <ShieldCheck size={28} className="mx-auto text-[#0369a1]" aria-hidden="true" />
          <h2 id="trust-safety-heading" className="mt-4 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl md:text-4xl">Hiring you can follow</h2>
          <p className="mt-3 text-sm text-neutral-600 sm:text-base">Clear information for candidates and employers, from first contact to offer</p>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, description }) => (
            <div key={title} className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs">
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-sky-100 bg-sky-50 text-[#0369a1]"><Icon size={22} aria-hidden="true" /></span>
              <h3 className="text-base font-bold text-neutral-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">{description}</p>
            </div>
          ))}
        </div>
        {jobs > 0 && (
          <dl className="mx-auto mt-14 grid max-w-2xl grid-cols-2 divide-x divide-neutral-100 rounded-2xl border border-neutral-200/80 bg-white p-8 text-center shadow-xs">
            {[[jobs, jobs === 1 ? "open job" : "open jobs"], [companies, companies === 1 ? "company hiring" : "companies hiring"]].map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="mt-2 text-sm font-medium text-neutral-600">{label}</dt>
                <dd className="text-3xl font-extrabold text-[#0369a1] sm:text-4xl">{value.toLocaleString("en-US")}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
