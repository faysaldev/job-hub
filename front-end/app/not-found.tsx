import { buttonVariants } from "@/src/components/ui/button";
import Link from "next/link";
import { SearchX } from "lucide-react";
export default function NotFound() {
  return <main className="jh-container flex min-h-[70vh] flex-col items-center justify-center gap-4 py-14 text-center" id="main-content">
    <div className="rounded-xl bg-canvas p-4 text-ink"><SearchX size={36} /></div>
    <p className="text-sm font-medium text-brand">404 · Page not found</p>
    <h1 className="text-3xl font-semibold tracking-tight text-ink">That page isn’t available.</h1>
    <p className="max-w-md text-sm leading-6 text-ink-soft">The link may be out of date or the content may have been removed.</p>
    <Link href="/job" className={buttonVariants({ className: "mt-2" })}>Browse available jobs</Link>
  </main>;
}
