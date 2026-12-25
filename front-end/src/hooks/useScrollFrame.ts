"use client";
import { useEffect, useRef } from "react";
import { wantsLessMotion } from "@/src/lib/appearance";

const listeners = new Set<() => void>();
let queued = false;
const run = () => { queued = false; listeners.forEach((listener) => listener()); };
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };

/** Calls `draw` at most once a frame while the page scrolls. Does nothing for people who asked for less movement. */
export function useScrollFrame(draw: () => void, media = "(prefers-reduced-motion: no-preference)") {
  const latest = useRef(draw);
  useEffect(() => { latest.current = draw; });
  useEffect(() => {
    const query = window.matchMedia(media), listener = () => latest.current();
    const update = () => {
      if (!query.matches || wantsLessMotion()) { listeners.delete(listener); return; }
      if (!listeners.size) { window.addEventListener("scroll", queue, { passive: true }); window.addEventListener("resize", queue, { passive: true }); }
      listeners.add(listener); queue();
    };
    update();
    query.addEventListener("change", update);
    return () => {
      query.removeEventListener("change", update); listeners.delete(listener);
      if (!listeners.size) { window.removeEventListener("scroll", queue); window.removeEventListener("resize", queue); }
    };
  }, [media]);
}
