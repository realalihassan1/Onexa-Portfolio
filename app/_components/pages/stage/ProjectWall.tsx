"use client";

import Link from "next/link";
import { useEffect, useRef, type PointerEvent } from "react";
import { wall } from "../wall";

const STEP = 22;
const angle = (index: number) => (index - (wall.length - 1) / 2) * STEP;

/**
 * All projects on a curved wall around the reader. The mouse or the keyboard turns it; on touch screens it is
 * a row to swipe. Every screen on it is real and leads to its case study.
 */
export default function ProjectWall() {
  const ring = useRef<HTMLUListElement>(null);
  const face = (degrees: number) => ring.current?.style.setProperty("--pan", `${degrees}deg`);
  // The row begins in its middle, at the client work.
  useEffect(() => {
    const row = ring.current?.parentElement;
    if (row && row.scrollWidth > row.clientWidth) row.scrollLeft = (row.scrollWidth - row.clientWidth) / 2;
  }, []);
  const look = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse") face((event.clientX / window.innerWidth - 0.5) * 2 * angle(wall.length - 1) * 0.72);
  };
  return (
    <nav aria-label="All projects" className="wall" onPointerMove={look}>
      <ul ref={ring}>
        {wall.map(({ slug, name, src, ground, ink }, i) => (
          <li key={slug} style={{ "--angle": `${angle(i)}deg` } as React.CSSProperties}>
            <Link href={`/projects/${slug}`} onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) face(angle(i)); }} style={{ backgroundColor: ground, color: ink }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- small files made for this wall */}
              {src ? <img src={src} alt="" width={560} height={350} decoding="async" draggable={false} /> : <span aria-hidden="true" className="wall-name">{name}</span>}
              <span className={src ? "wall-label" : "sr-only"}>{name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
