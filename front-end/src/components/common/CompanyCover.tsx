import { cn } from "@/lib/utils";

const LOOKS = [["bg-brand-100", "fill-brand-300", "fill-brand"], ["bg-amber-100", "fill-amber-300", "fill-ink"], ["bg-emerald-100", "fill-emerald-300", "fill-emerald-700"], ["bg-rose-100", "fill-rose-300", "fill-brand"], ["bg-orange-100", "fill-orange-300", "fill-brand"]];
/** A drawn band behind a logo. The same name always gives the same colours and shapes. */
export default function CompanyCover({ name, className }: { name: string; className?: string }) {
  const seed = [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7);
  const [back, light, strong] = LOOKS[seed % LOOKS.length];
  const shape = (index: number) => {
    const x = index * 80, kind = Math.floor(seed / (index + 1)) % 4, colour = (seed + index) % 3 ? light : strong;
    if (kind === 0) return <circle key={index} cx={x + 40} cy="40" r="26" className={colour} />;
    if (kind === 1) return <path key={index} d={`M${x} 80a80 80 0 0 1 80-80v80Z`} className={colour} />;
    if (kind === 2) return <rect key={index} x={x + 16} y="16" width="48" height="48" rx="12" className={colour} />;
    return <path key={index} d={`M${x} 0h80a80 80 0 0 1-80 80Z`} className={colour} />;
  };
  return <span aria-hidden="true" className={cn("block overflow-hidden", back, className)}><svg viewBox="0 0 800 80" preserveAspectRatio="xMaxYMid slice" className="size-full">{Array.from({ length: 10 }, (_, index) => shape(index))}</svg></span>;
}
