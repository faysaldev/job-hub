import Link from "next/link";
import PublicPage, { Mark, PageHero } from "@/src/components/public/PublicPage";
import { buttonVariants } from "@/src/components/ui/button";
export default function NotFound() {
  return <PublicPage className="bg-canvas"><PageHero title={<>This page is <Mark>gone</Mark></>} actions={<><Link href="/job" className={buttonVariants()}>Browse jobs</Link><Link href="/" className={buttonVariants({ variant: "outline" })}>Go to the home page</Link></>}>The link may be old, or the job was taken down.</PageHero></PublicPage>;
}
