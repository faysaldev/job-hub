import Link from "next/link";

/** The name with its second half marked, like the highlighted word in the page headings. */
export default function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} aria-label="JobHub home" className="inline-flex shrink-0 items-center gap-1 text-xl font-bold tracking-tight text-ink">
      Job<span className="rounded-sm bg-brand px-1.5 py-0.5 leading-tight text-white">Hub</span>
    </Link>
  );
}
