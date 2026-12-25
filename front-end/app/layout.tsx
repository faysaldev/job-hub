import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import ReduxProvider from "@/src/Provider/ReduxProvider";
import PushKeeper from "@/src/components/notifications/PushKeeper";
import SocketProvider from "@/src/Provider/SocketProvider";
import ConfirmHost from "@/src/components/feedback/ConfirmHost";
import CookieNotice from "@/src/components/common/CookieNotice";
import { Toaster } from "sonner";

const font = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-main" });
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "JobHub",
  title: { default: "JobHub | Find jobs and hire talent", template: "%s | JobHub" },
  description: "Browse available jobs, follow your applications and manage recruitment in JobHub.",
  openGraph: { type: "website", siteName: "JobHub", title: "JobHub | Find jobs and hire talent", description: "One platform for finding work and managing recruitment.", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  category: "jobs",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={font.variable}><body className="font-sans antialiased"><ReduxProvider><SocketProvider><Toaster position="top-right" style={{ fontFamily: "inherit" }} richColors closeButton /><PushKeeper />{children}<ConfirmHost /><CookieNotice /></SocketProvider></ReduxProvider></body></html>;
}
