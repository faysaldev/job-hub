"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";
import Picture from "@/src/components/common/Picture";
import { companyLook } from "@/src/lib/companyLook";

/** The company's own logo, or its first letter when there is none. */
export default function CompanyLogo({ name, src, className = "h-11 w-11" }: { name: string; src?: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const corner = "rounded-[calc(25%*var(--jh-corner))]", box = `${className} ${corner} grid shrink-0 place-items-center overflow-hidden`;
  if (src && !failed)
    return <span className={`${box} border border-line bg-white p-1`}><Picture src={src} alt={`${name} logo`} width={96} height={96} onError={() => setFailed(true)} className="h-full w-full object-contain" /></span>;
  return <span aria-hidden="true" className={cn("@container grid shrink-0 place-items-center overflow-hidden", companyLook(name).logo, className, corner)}><span className="text-[45cqi] leading-none font-bold">{name.trim().charAt(0).toUpperCase() || "?"}</span></span>;
}
