"use client";
import { useRef, type ReactNode } from "react";
import { useScrollFrame } from "@/src/hooks/useScrollFrame";

/** Moves at its own speed on large screens: 0.1 drifts a little, a minus value goes the other way.
 * `from="top"` starts in place at the top of the page; otherwise it is in place at the middle of the screen. */
export default function Parallax({ children, speed = 0.1, from = "middle", className }: { children: ReactNode; speed?: number; from?: "top" | "middle"; className?: string }) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null);
  useScrollFrame(() => {
    if (!box.current || !inner.current) return;
    const { top, height } = box.current.getBoundingClientRect();
    if (top > window.innerHeight * 1.5 || top + height < -window.innerHeight) return;
    const offset = from === "top" ? window.scrollY : window.innerHeight / 2 - (top + height / 2);
    inner.current.style.transform = `translate3d(0, ${Math.round(offset * speed * 10) / 10}px, 0)`;
  }, "(prefers-reduced-motion: no-preference) and (min-width: 1024px)");
  return <div ref={box} className={className}><div ref={inner} className="will-change-transform">{children}</div></div>;
}
