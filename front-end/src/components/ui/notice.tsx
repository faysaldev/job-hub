import type { ReactNode } from "react";
import { AlertCircle, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

const looks = {
  error: { icon: AlertCircle, className: "border-red-200 bg-red-50 text-red-800" },
  success: { icon: CircleCheck, className: "border-emerald-200 bg-emerald-50 text-emerald-900" },
  warning: { icon: TriangleAlert, className: "border-amber-200 bg-amber-50 text-amber-900" },
  info: { icon: Info, className: "border-brand-200 bg-brand-50 text-brand-900" },
};
/** A message inside a page or form. Errors are read out at once. */
export function Notice({ tone = "info", className, children }: { tone?: keyof typeof looks; className?: string; children: ReactNode }) {
  const { icon: Icon, className: look } = looks[tone];
  return <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm leading-6", look, className)}><Icon aria-hidden="true" className="mt-1 size-4 shrink-0" /><div className="min-w-0">{children}</div></div>;
}
