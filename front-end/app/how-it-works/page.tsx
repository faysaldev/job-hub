import type { Metadata } from "next";
import BothSides from "@/src/components/public/BothSides";
import ClosingBanner from "@/src/components/public/ClosingBanner";
import PublicPage from "@/src/components/public/PublicPage";

export const metadata: Metadata = { title: "How JobHub works", description: "The steps from creating a profile to an offer, and from posting a job to hiring someone.", alternates: { canonical: "/how-it-works" } };
export default function Page() {
  return <PublicPage className="bg-canvas"><BothSides /><ClosingBanner title="Start with a profile" steps={[{ label: "Create an account", href: "/sign-up" }, { label: "Look at jobs first", href: "/job" }]} /></PublicPage>;
}
