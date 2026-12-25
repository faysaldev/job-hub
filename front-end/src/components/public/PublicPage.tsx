import type { ReactNode } from "react";
import Header from "@/src/components/common/Header";
import Footer from "@/src/components/common/Footer";
import { cn } from "@/lib/utils";

export default function PublicPage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex min-h-screen flex-col bg-white", className)}><Header /><main id="main-content" className="flex-1">{children}</main><Footer /></div>;
}

/** The word in a heading that stands out. */
export const Mark = ({ children }: { children: ReactNode }) => <span className="jh-mark">{children}</span>;
