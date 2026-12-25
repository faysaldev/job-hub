"use client";
import { BRAND } from "@/src/lib/brand";
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang="en"><body style={{ fontFamily: "system-ui, sans-serif", color: BRAND.ink, background: BRAND.canvas, padding: "15vh 20px", textAlign: "center" }}>
    <main><h1>Something went wrong</h1><p>We couldn’t display this page. Please try again.</p><button onClick={reset} style={{ background: BRAND.ink, color: "white", padding: "12px 20px", borderRadius: "999px", border: 0 }}>Try again</button></main>
  </body></html>;
}
