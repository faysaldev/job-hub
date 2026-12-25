"use client";
import { useRef, type ReactNode } from "react";
import { useScrollFrame } from "@/src/hooks/useScrollFrame";

/** Slides sideways while the page is scrolled past it. */
export default function Drift({ children, speed, className }: { children: ReactNode; speed: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null);
  useScrollFrame(() => {
    if (!box.current || !inner.current) return;
    const { top, height } = box.current.getBoundingClientRect();
    if (top > window.innerHeight * 1.2 || top + height < -200) return;
    inner.current.style.transform = `translate3d(${Math.round((window.innerHeight - top) * speed)}px, 0, 0)`;
  });
  return <div ref={box} className={className}><div ref={inner} className="will-change-transform">{children}</div></div>;
}
