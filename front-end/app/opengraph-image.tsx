import { ImageResponse } from "next/og";
import { BRAND } from "@/src/lib/brand";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function OpenGraphImage() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", background: BRAND.canvas, display: "flex", flexDirection: "column", justifyContent: "center", padding: "90px", color: BRAND.ink, fontFamily: "sans-serif" }}>
    <div style={{ display: "flex", gap: "14px", alignItems: "center", fontSize: "38px", fontWeight: 700, color: BRAND.ink }}><div style={{ width: 40, height: 40, borderRadius: 10, background: BRAND.brand }} />JobHub</div>
    <div style={{ display: "flex", fontSize: "65px", fontWeight: 700, lineHeight: 1.15, marginTop: "50px", letterSpacing: "-2px" }}>Find jobs. Build your next chapter.</div>
    <div style={{ fontSize: "27px", color: BRAND.inkSoft, marginTop: "28px" }}>A better way to search and hire.</div>
  </div>, size);
}
