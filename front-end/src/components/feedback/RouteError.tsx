"use client";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RefreshCw, PlugZap } from "lucide-react";
import NoticePage, { IconRing } from "@/src/components/feedback/NoticePage";
import PublicPage from "@/src/components/public/PublicPage";
import { Button, buttonVariants } from "@/src/components/ui/button";

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // These pages already stand inside the frame of a workspace.
  const framed = /^\/(admin|notifications)(\/|$)/.test(usePathname());
  useEffect(() => {
    // Do not expose stack traces or private server details to users.
    if (process.env.NODE_ENV !== "production") console.error("JobHub route error", error);
  }, [error]);
  const message = <NoticePage picture={<IconRing icon={PlugZap} tone="danger" />} title="This page did not load"
    actions={<><Button onClick={reset}><RefreshCw /> Try again</Button><Link href="/contact" className={buttonVariants({ variant: "outline" })}>Tell us about it</Link></>}>The fault is on our side. Try again in a moment.</NoticePage>;
  return framed ? message : <PublicPage className="bg-canvas">{message}</PublicPage>;
}
