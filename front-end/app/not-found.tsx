import type { Metadata } from "next";
import Link from "next/link";
import StageLine from "@/src/components/common/StageLine";
import NoticePage from "@/src/components/feedback/NoticePage";
import PublicPage from "@/src/components/public/PublicPage";
import { buttonVariants } from "@/src/components/ui/button";
export const metadata: Metadata = { title: "Page not found" };
export default function NotFound() {
  return <PublicPage className="bg-canvas"><NoticePage title="This page is not here" picture={<div className="w-full max-w-105"><StageLine bare stopped at={1} steps={["1", "2", "3", "4"]} /></div>}
    actions={<><Link href="/job" className={buttonVariants()}>Find jobs</Link><Link href="/" className={buttonVariants({ variant: "outline" })}>Go to the front page</Link></>}>The job may be closed, or the address has a small mistake in it.</NoticePage></PublicPage>;
}
