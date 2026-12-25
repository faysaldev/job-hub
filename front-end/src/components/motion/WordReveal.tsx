"use client";
import { useRef } from "react";
import { useScrollFrame } from "@/src/hooks/useScrollFrame";

/** Large text whose words light up one after another while it is scrolled past. */
export default function WordReveal({ children, className }: { children: string; className?: string }) {
  const line = useRef<HTMLParagraphElement>(null);
  const words = children.split(" ");
  useScrollFrame(() => {
    if (!line.current) return;
    const { top, height } = line.current.getBoundingClientRect(), screen = window.innerHeight;
    const progress = (screen * 0.85 - top) / (screen * 0.45 + height);
    [...line.current.children].forEach((word, index) => word.toggleAttribute("data-dim", index / words.length > progress));
  });
  return <p ref={line} className={className}>{words.map((word, index) => <span key={index} className="jh-word">{word}{index < words.length - 1 ? " " : ""}</span>)}</p>;
}
