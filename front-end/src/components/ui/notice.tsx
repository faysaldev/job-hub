import type { ReactNode } from "react";
import { AlertCircle, CircleCheck, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const looks = {
  error: { icon: AlertCircle, className: "bg-danger-soft text-danger" },
  success: { icon: CircleCheck, className: "bg-ok-soft text-ok" },
  warning: { icon: TriangleAlert, className: "bg-warn-soft text-warn" },
  info: { icon: Info, className: "bg-brand-100 text-brand-700" },
};
/** A message inside a page or form. Errors are read out at once. */
export function Notice({ tone = "info", icon, className, children }: { tone?: keyof typeof looks; icon?: LucideIcon; className?: string; children: ReactNode }) {
  const { icon: usual, className: look } = looks[tone], Icon = icon ?? usual;
  return <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start gap-2.5 rounded-xl px-4 py-3.5 text-sm leading-normal font-medium", look, className)}><Icon aria-hidden="true" className="size-4.75 shrink-0" /><div className="min-w-0">{children}</div></div>;
}
