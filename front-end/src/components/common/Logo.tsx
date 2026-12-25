import Link from "next/link";

/** The name with its second half marked, like the highlighted word in the page headings. */
export default function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} aria-label="JobHub home" className={`inline-flex shrink-0 items-center gap-0.75 text-window leading-normal font-extrabold tracking-[-.03em] ${light ? "text-white" : "text-ink"}`}>
      Job<span className="rounded-[7px] bg-brand px-1.75 pt-px pb-0.5 text-white">Hub</span>
    </Link>
  );
}
