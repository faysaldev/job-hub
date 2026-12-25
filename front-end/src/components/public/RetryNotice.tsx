"use client";
import { useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/src/components/ui/button";

/** For pages built on the server: asks it to try again without leaving the page. */
export default function RetryNotice({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  return <div role="alert" className="bg-canvas py-10"><div className="jh-container flex flex-wrap items-center justify-center gap-4 text-sm text-ink-soft"><p>{children}</p>
    <Button variant="outline" size="sm" loading={busy} onClick={() => start(() => router.refresh())}>{!busy && <RefreshCw />} Try again</Button></div></div>;
}
