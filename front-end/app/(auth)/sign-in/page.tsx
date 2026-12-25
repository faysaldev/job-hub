import type { Metadata } from "next";
import SignInPage from "@/src/Page/Auth/SignInPage";
export const metadata: Metadata = { title: "Sign in", description: "Sign in to JobHub.", robots: { index: false, follow: false } };
export default function Page() { return <SignInPage />; }
