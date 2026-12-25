"use client";
import { Children, useRef, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/src/components/ui/button";

/** A row of cards that can be swiped, scrolled with the keyboard or moved with the two buttons. */
export default function Slider({ label, children }: { label: string; children: ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const move = (direction: 1 | -1) => row.current?.scrollBy({ left: direction * Math.max(280, row.current.clientWidth * 0.8) });
  const many = Children.count(children) > 3;
  return (
    <div>
      <ul ref={row} aria-label={label} tabIndex={0} className={`jh-slider -mx-4 flex gap-5 overflow-x-auto scroll-smooth px-4 py-4 ${many ? "" : "lg:justify-center"}`}>
        {Children.map(children, (child) => <li className="w-72 shrink-0 snap-center sm:w-80">{child}</li>)}
      </ul>
      <div className={`mt-6 flex justify-center gap-2 ${many ? "" : "lg:hidden"}`}>
        <Button variant="outline" size="icon" aria-label={`${label}: back`} onClick={() => move(-1)}><ArrowLeft /></Button>
        <Button variant="outline" size="icon" aria-label={`${label}: forward`} onClick={() => move(1)}><ArrowRight /></Button>
      </div>
    </div>
  );
}
