import { cn } from "@/lib/utils";
import Picture from "@/src/components/common/Picture";
import { initials, personLook } from "@/src/lib/companyLook";

/** A person's photo, or their initials. Nothing is asked from another website. */
export default function Avatar({ name = "", src, className = "size-14" }: { name?: string; src?: string; className?: string }) {
  if (src) return <Picture src={src} alt="" width={96} height={96} className={`${className} shrink-0 rounded-full object-cover`} />;
  return <span aria-hidden="true" className={cn("@container grid shrink-0 place-items-center rounded-full", personLook(name), className)}><span className="text-[36cqi] leading-none font-bold">{initials(name)}</span></span>;
}
