"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { wantsLessMotion } from "@/src/lib/appearance";

/** Rises into view once, the first time it is scrolled to. Without JavaScript, or for less movement, it is simply there. */
export default function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = box.current;
    if (!element || wantsLessMotion() || element.getBoundingClientRect().top < window.innerHeight) return;
    element.dataset.reveal = "waiting";
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.dataset.reveal = "shown"; observer.disconnect();
    }, { rootMargin: "0px 0px -10% 0px" });
    observer.observe(element);
    return () => { observer.disconnect(); delete element.dataset.reveal; };
  }, []);
  return <div ref={box} className={className} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>{children}</div>;
}
