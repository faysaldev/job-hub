"use client";
import { useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import Drift from "@/src/components/motion/Drift";

/** Rows of links that run past, each the other way from the one before. Scrolling pushes them along; the button, or pointing at them, stops them. */
export default function Marquee({ label, rows }: { label: string; rows: Array<{ items: ReactNode[]; className: string }> }) {
  const [paused, setPaused] = useState(false);
  return (
    <section aria-label={label} className="relative overflow-hidden bg-white py-10">
      <div className="jh-marquee" data-paused={paused || undefined}>
        {rows.map(({ items, className }, index) => {
          // Enough copies to be wider than any screen. Only the first can be reached or read out.
          const copies = Math.max(1, Math.ceil(10 / items.length));
          const half = (second: boolean) => Array.from({ length: copies }, (_, copy) => <ul key={copy} inert={second || copy > 0} aria-hidden={second || copy > 0 || undefined} className="flex shrink-0 items-center">{items.map((item, at) => <li key={at} className="shrink-0">{item}</li>)}</ul>);
          return <Drift key={index} speed={index % 2 ? 0.14 : -0.14} className={className}>
            <div className={`jh-run ${index % 2 ? "jh-run-back" : ""}`} style={{ animationDuration: `${copies * items.length * 5}s` }}><div className="flex shrink-0">{half(false)}</div><div className="flex shrink-0">{half(true)}</div></div>
          </Drift>;
        })}
      </div>
      <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Start the moving rows" : "Stop the moving rows"} className="jh-run-button absolute bottom-1 right-3 grid size-8 place-items-center rounded-full text-ink-soft hover:bg-gray-100 hover:text-ink">{paused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}</button>
    </section>
  );
}
