import { cn } from "@/lib/utils";
import { companyLook } from "@/src/lib/companyLook";

/** A drawn band behind a logo, in the colours of the company. The same name always gives the same shapes. */
export default function CompanyCover({ name, className }: { name: string; className?: string }) {
  const { band, main, second } = companyLook(name);
  const shape = (kind: number) => [<path key="a" d="M0 120A120 120 0 0 1 120 0V120Z" className={main} />, <circle key="b" cx="60" cy="60" r="34" className={second} />, <rect key="c" width="60" height="120" opacity=".35" className={main} />,
    <path key="d" d="M0 0A120 120 0 0 0 120 120V0Z" opacity=".6" className={main} />, <rect key="e" x="34" y="34" width="52" height="52" rx="14" className={main} />][kind];
  return <span aria-hidden="true" className={cn("block overflow-hidden", band, className)}><svg viewBox="0 0 960 120" preserveAspectRatio="xMidYMid slice" className="size-full">{Array.from({ length: 8 }, (_, index) => <g key={index} transform={`translate(${index * 120} 0)`}>{shape((index * 3 + name.length) % 5)}</g>)}</svg></span>;
}
