import { Skeleton } from "@/src/components/feedback/LoadingStates";
export default function DetailLoading({ what }: { what: string }) {
  return <div role="status" className="flex-1"><span className="sr-only">Loading {what}</span><div className="border-b border-line bg-white py-14"><div className="jh-container flex gap-5"><Skeleton className="size-20 shrink-0" /><div className="flex-1 space-y-3"><Skeleton className="h-10 max-w-md" /><Skeleton className="h-5 max-w-xs" /></div></div></div>
    <div className="jh-container grid gap-6 py-10 lg:grid-cols-3"><div className="space-y-5 lg:col-span-2"><Skeleton className="h-40" /><Skeleton className="h-64" /></div><Skeleton className="h-72" /></div></div>;
}
