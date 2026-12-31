"use client";

import type { PointerEvent, ReactNode } from "react";

/** Lets a real screen lean a few degrees towards the mouse. Touch and reduced motion leave it flat. */
export default function Tilt({ className = "", children }: { className?: string; children: ReactNode }) {
  const lean = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--tilt-y", `${(((event.clientX - box.left) / box.width) - 0.5) * 9}deg`);
    event.currentTarget.style.setProperty("--tilt-x", `${(0.5 - (event.clientY - box.top) / box.height) * 7}deg`);
  };
  const rest = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.removeProperty("--tilt-x");
    event.currentTarget.style.removeProperty("--tilt-y");
  };
  return <div className={`tilt ${className}`} onPointerMove={lean} onPointerLeave={rest}><div>{children}</div></div>;
}
