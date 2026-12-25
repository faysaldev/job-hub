import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import ReduxProvider from "@/src/Provider/ReduxProvider";
import PushKeeper from "@/src/components/notifications/PushKeeper";
import SocketProvider from "@/src/Provider/SocketProvider";
import ConfirmGate from "@/src/components/feedback/ConfirmGate";
import CookieNotice from "@/src/components/common/CookieNotice";
import { appearanceVars, DEFAULT_APPEARANCE, sameAppearance } from "@/src/lib/appearance";
import { siteAppearance } from "@/src/lib/siteAppearance";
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
/** Pages built while the API was offline get the chosen look on their next refresh. */
export const revalidate = 60;
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const look = await siteAppearance(), changed = !sameAppearance(look, DEFAULT_APPEARANCE);
  return <html lang="en" className={font.variable} style={changed ? appearanceVars(look) as React.CSSProperties : undefined} data-motion={look.motion === "full" ? undefined : look.motion}><body className="font-sans antialiased"><ReduxProvider><SocketProvider><Toaster position="top-right" style={{ fontFamily: "inherit" }} richColors closeButton /><PushKeeper />{children}<ConfirmGate /><CookieNotice /></SocketProvider></ReduxProvider></body></html>;
}
