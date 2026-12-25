import Link from "next/link";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import Reveal from "@/src/components/motion/Reveal";
import { SectionHeading } from "@/src/components/public/PublicPage";
import Slider from "@/src/components/public/Slider";
import { Stars } from "@/src/components/reviews/Stars";
import type { DiscoveryReview } from "@/src/redux/features/generals/generalsApi";

/** Real published reviews only, so the section is missing until there are some. Never add made-up quotes here. */
export default function ReviewsSection({ reviews }: { reviews: DiscoveryReview[] }) {
  if (!reviews.length) return null;
  return (
    <section className="overflow-hidden bg-white py-20 sm:py-28" aria-labelledby="reviews-heading">
      <div className="jh-container">
        <Reveal><SectionHeading id="reviews-heading" title="What people like about their work" className="mb-8">From company reviews of four stars and up. Each company page shows all of them.</SectionHeading></Reveal>
        <Reveal><Slider label="Reviews">
          {reviews.map(({ _id, title, pros, rating, role, employment, company }) => (
            <figure key={_id} className="flex h-full flex-col rounded-2xl border border-line bg-white p-6 shadow-sm"><Stars value={rating} size={16} />
              <blockquote className="mt-4 mb-6">{title && <p className="font-semibold text-ink">{title}</p>}<p className="mt-2 line-clamp-6 text-sm leading-6 text-ink-soft">{pros}</p></blockquote>
              <figcaption className="mt-auto flex items-center gap-3 border-t border-line pt-4 text-sm"><CompanyLogo name={company.companyName} src={company.companyLogo} className="size-10" />
                <span className="min-w-0"><span className="block truncate font-medium text-ink">{employment === "former" ? "Former " : ""}{role}</span><Link href={`/company/${company._id}#reviews`} className="block truncate text-ink-soft hover:text-brand hover:underline">{company.companyName}</Link></span></figcaption></figure>
          ))}
        </Slider></Reveal>
      </div>
    </section>
  );
}
