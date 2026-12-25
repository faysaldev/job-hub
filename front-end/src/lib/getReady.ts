"use client";
import { useCallback, useSyncExternalStore } from "react";

/** The small list next to an interview. What is ticked stays in this browser, one entry per interview. */
export const READY_STEPS = ["Read the job and the company page again", "Pick two projects you can explain", "Test your microphone and camera", "Check the time zone", "Write down three questions"];
const KEY = "jobhub:get-ready", CHANGED = "jobhub:get-ready", KEEP = 20;
type Ticks = Array<[interview: string, done: number[]]>;
const read = (): string => { try { return localStorage.getItem(KEY) || "[]"; } catch { return "[]"; } };
export const parseTicks = (text: string): Ticks => {
  try { const rows: unknown = JSON.parse(text); return Array.isArray(rows) ? rows.filter((row): row is Ticks[number] => Array.isArray(row) && typeof row[0] === "string" && Array.isArray(row[1])) : []; } catch { return []; }
};
const listen = (change: () => void) => {
  window.addEventListener(CHANGED, change); window.addEventListener("storage", change);
  return () => { window.removeEventListener(CHANGED, change); window.removeEventListener("storage", change); };
};
export function useGetReady(interviewId?: string) {
  const all = parseTicks(useSyncExternalStore(listen, read, () => "[]")), done = all.find(([id]) => id === interviewId)?.[1] ?? [];
  const toggle = useCallback((step: number) => {
    if (!interviewId) return;
    const rows = parseTicks(read()), old = rows.find(([id]) => id === interviewId)?.[1] ?? [];
    const next = old.includes(step) ? old.filter((item) => item !== step) : [...old, step];
    try { localStorage.setItem(KEY, JSON.stringify([[interviewId, next], ...rows.filter(([id]) => id !== interviewId)].slice(0, KEEP))); } catch { /* Not kept; nothing depends on it. */ }
    window.dispatchEvent(new Event(CHANGED));
  }, [interviewId]);
  return { done: done.filter((step) => READY_STEPS[step]), toggle };
}
