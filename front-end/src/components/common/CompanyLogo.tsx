"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";
import Picture from "@/src/components/common/Picture";

const TINTS = ["bg-brand-100 text-brand-700", "bg-gray-900 text-white", "bg-emerald-100 text-emerald-800", "bg-amber-100 text-amber-800", "bg-rose-100 text-rose-800"];

/** The company's own logo, or its first letter when there is none. */
export default function CompanyLogo({ name, src, className = "h-11 w-11" }: { name: string; src?: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const box = `${className} grid shrink-0 place-items-center overflow-hidden rounded-xl`;
  if (src && !failed)
    return <span className={`${box} border border-line bg-white p-1`}><Picture src={src} alt={`${name} logo`} width={96} height={96} onError={() => setFailed(true)} className="h-full w-full object-contain" /></span>;
  const tint = TINTS[[...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % TINTS.length];
  return <span aria-hidden="true" className={cn("grid shrink-0 place-items-center overflow-hidden rounded-xl text-lg font-semibold", tint, className)}>{name.trim().charAt(0).toUpperCase() || "?"}</span>;
}
