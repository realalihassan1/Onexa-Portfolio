"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import ScrollStage from "../stage/ScrollStage";
import EcosystemDrawing from "./EcosystemDrawing";
import { views } from "./story";

const EcosystemWorld = dynamic(() => import("./EcosystemWorld"), { ssr: false });
const stops = views.map(({ side }) => ({ at: [side, 0] as [number, number] }));

/** The About page's chapters, read beside one scene that changes with them. */
export default function EcosystemStage({ children }: { children: ReactNode }) {
  return <ScrollStage phone="pinned" stops={stops} fallback={<EcosystemDrawing />} world={(state) => <EcosystemWorld {...state} />}>{children}</ScrollStage>;
}
