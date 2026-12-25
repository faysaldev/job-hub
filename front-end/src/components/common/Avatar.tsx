import { cn } from "@/lib/utils";
import Picture from "@/src/components/common/Picture";

/** A person's photo, or their first letter. Nothing is asked from another website. */
export default function Avatar({ name = "", src, className = "size-14" }: { name?: string; src?: string; className?: string }) {
  if (src) return <Picture src={src} alt="" width={96} height={96} className={`${className} shrink-0 rounded-full object-cover`} />;
  return <span aria-hidden="true" className={cn("grid shrink-0 place-items-center rounded-full bg-brand-100 text-lg font-semibold text-brand-800", className)}>{name.trim().charAt(0).toUpperCase() || "?"}</span>;
}
