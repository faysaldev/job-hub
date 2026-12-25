import { Suspense } from "react";
import type { Metadata } from "next";
import MyReviews from "@/src/components/reviews/MyReviews";
export const metadata: Metadata = { title: "My reviews", robots: { index: false, follow: false } };
export default function Page() { return <Suspense><MyReviews /></Suspense>; }
