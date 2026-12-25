import type { Metadata } from "next";
import SignUpPage from "@/src/Page/Auth/SignUpPage";
export const metadata: Metadata = { title: "Create an account", description: "Create a free JobHub account to find work or to hire.", robots: { index: false, follow: false } };
export default function Page() { return <SignUpPage />; }
