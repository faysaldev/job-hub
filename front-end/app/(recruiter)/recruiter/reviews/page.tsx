import type { Metadata } from "next";
import EmployerReviews from "@/src/components/reviews/EmployerReviews";
export const metadata: Metadata = { title: "Company reviews", robots: { index: false, follow: false } };
export default function Page() { return <EmployerReviews />; }
