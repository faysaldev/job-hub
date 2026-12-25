"use client";
import { useSyncExternalStore } from "react";

const never = () => () => undefined;
const format = (value: string, timeZone?: string) => { const date = new Date(value); return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone }); };
/** A date where the reader is. The server does not know that place, so its page starts with the UTC date. */
export default function DateText({ value }: { value: string }) {
  return <time dateTime={value}>{useSyncExternalStore(never, () => format(value), () => format(value, "UTC"))}</time>;
}
const STEPS = [[31536000, "year"], [2592000, "month"], [86400, "day"], [3600, "hour"], [60, "minute"]] as const;
const ago = (value: string) => {
  const seconds = Math.floor((Date.now() - Date.parse(value)) / 1000), step = STEPS.find(([size]) => seconds >= size);
  if (!step) return "just now";
  const count = Math.floor(seconds / step[0]);
  return `${count} ${step[1]}${count === 1 ? "" : "s"} ago`;
};
export function AgoText({ value }: { value: string }) {
  return <time dateTime={value}>{useSyncExternalStore(never, () => ago(value), () => format(value, "UTC"))}</time>;
}
