import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { badgeVariants } from "@/src/components/ui/badge";
import { buttonVariants } from "@/src/components/ui/button";
import { fieldLook } from "@/src/components/ui/input";
import { ErrorState, EmptyState } from "@/src/components/feedback/StateViews";
import { Skeleton } from "@/src/components/feedback/LoadingStates";

/** The shared controls as class names, for plain buttons, links and fields. */
export const ui = {
  primary: buttonVariants(),
  secondary: buttonVariants({ variant: "outline" }),
  card: "rounded-2xl border border-line bg-white p-6 shadow-sm",
  field: cn(fieldLook, "min-h-11 py-2"),
  input: cn(fieldLook, "mt-1 min-h-11 py-2"),
  label: "block text-sm font-bold text-ink",
  h2: "text-lg font-bold tracking-tight text-ink",
  chip: badgeVariants({ variant: "secondary" }),
};
export function PageHeader({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <header className="flex flex-wrap items-end justify-between gap-4"><div>
    <h1 className="text-page font-bold tracking-[-.025em] text-ink">{title}</h1>{children && <p className="mt-1.5 max-w-155 text-field text-ink-soft">{children}</p>}</div>{action && <div className="flex flex-wrap gap-2.5">{action}</div>}</header>;
}
export function ListState({ loading, error, retry, what }: { loading: boolean; error: boolean; retry: () => void; what: string }) {
  if (loading) return <div role="status" className="space-y-3"><span className="sr-only">Loading {what}</span><Skeleton className="h-20" /><Skeleton className="h-20" /></div>;
  if (error) return <ErrorState title={`Could not load ${what}`} description="Check your connection and try again." onRetry={retry} />;
  return null;
}
export const Empty = ({ children }: { children: ReactNode }) => <EmptyState title="" description="">{children}</EmptyState>;
