import type { ReactNode } from "react";
import { edge } from "../parts";

/** On phones the 3D stays above the words, so a link to a chapter has to stop below it. */
const landing = "scroll-mt-[calc(43svh-4rem)] md:scroll-mt-0";

/**
 * One part of a page read beside the 3D of its ScrollStage. The words keep to one side on wide screens and
 * lie below the object on phones.
 */
export default function Chapter({ id, side = "left", tall = true, labelledBy, className = "", children }: { id?: string; side?: "left" | "right"; /** Fills the screen on its own. */ tall?: boolean; labelledBy?: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} data-stop="" aria-labelledby={labelledBy} className={`stage-chapter flex items-center py-10 md:py-24 ${tall ? "md:min-h-[100svh]" : "md:min-h-[82svh]"} ${id ? landing : ""} ${edge} ${className}`}>
      <div className={`w-full md:w-[47%] lg:w-[44%] ${side === "right" ? "md:ml-auto" : ""}`}>{children}</div>
    </section>
  );
}
