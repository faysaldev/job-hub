"use client";
import { useEffect, useRef } from "react";
import { wantsLessMotion } from "@/src/lib/appearance";

/** Counts up once when it is first seen. The page always holds the real number, also without scripts. */
export default function CountUp({ value }: { value: number }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = box.current, final = value.toLocaleString("en-US");
    if (!element || wantsLessMotion() || value < 2) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const done = Math.min(1, (now - start) / 900);
        element.textContent = done < 1 ? Math.round(value * (1 - (1 - done) ** 3)).toLocaleString("en-US") : final;
        if (done < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); element.textContent = final; };
  }, [value]);
  return <span ref={box} className="tabular-nums">{value.toLocaleString("en-US")}</span>;
}
