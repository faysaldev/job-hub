"use client";
import { useEffect, useState } from "react";

/** The id of the part of the page that crosses the middle of the screen. */
export function useActiveSection(ids: string[], margin = "-45% 0px -50% 0px") {
  const [active, setActive] = useState(ids[0]), key = ids.join(" ");
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => { const seen = entries.find((entry) => entry.isIntersecting); if (seen) setActive(seen.target.id); else if (window.scrollY < 80) setActive(key.split(" ")[0]); }, { rootMargin: margin });
    for (const id of key.split(" ")) { const part = document.getElementById(id); if (part) observer.observe(part); }
    return () => observer.disconnect();
  }, [key, margin]);
  return active;
}
