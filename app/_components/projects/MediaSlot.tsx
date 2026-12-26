"use client";

import { useEffect, useRef } from "react";
import ProjectMotif from "./ProjectMotif";
import { projectMedia } from "./projectMedia";

type Props = {
  /** The slot's name in projectMedia.ts. */
  name: string;
  /** Which project it belongs to, counting from 0. */
  project: number;
  className?: string;
  /** "ambient" videos play silently by themselves while `playing`; "controls" videos wait for the visitor. */
  video?: "ambient" | "controls";
  playing?: boolean;
  /** Whether the placeholder shows the project's line drawing. */
  drawing?: boolean;
};

/** A 16:10 frame that shows a project's screenshot or video, or a placeholder until there is one. */
export default function MediaSlot({ name, project, className = "", video = "controls", playing = false, drawing = true }: Props) {
  const player = useRef<HTMLVideoElement>(null);
  const media = projectMedia[name];

  useEffect(() => {
    if (video !== "ambient" || !player.current) return;
    if (playing) player.current.play().catch(() => { /* The browser may not allow it; the poster stays. */ });
    else player.current.pause();
  }, [playing, video]);

  return (
    <div data-media-slot={name} className={`relative aspect-[16/10] overflow-hidden rounded-[3px] border border-white/15 bg-[linear-gradient(140deg,rgb(23_30_44/.78),rgb(10_14_25/.86)_55%,rgb(16_23_37/.8))] shadow-[0_40px_90px_-30px_rgb(0_0_0/.8),inset_0_1px_0_rgb(255_255_255/.14)] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- files are supplied ready-sized, and the frame reserves their space */}
      {media?.type === "image" && <img src={media.src} alt={media.alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-top" />}
      {media?.type === "video" && <video ref={player} src={media.src} poster={media.poster} aria-label={media.alt} muted={video === "ambient"} loop={video === "ambient"} controls={video === "controls"} playsInline preload={media.poster ? "none" : "metadata"} className="absolute inset-0 h-full w-full object-cover object-top" />}
      {!media && <>
        {drawing && <ProjectMotif index={project} className="absolute left-1/2 top-[46%] h-[70%] -translate-x-1/2 -translate-y-1/2 text-[#9fb4d6] opacity-[.2]" />}
        <span aria-hidden="true" className="absolute inset-[4.5%] bg-[linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor),linear-gradient(currentColor,currentColor)] bg-no-repeat text-white/35 [background-position:0_0,0_0,100%_0,100%_0,0_100%,0_100%,100%_100%,100%_100%] [background-size:14px_1px,1px_14px,14px_1px,1px_14px,14px_1px,1px_14px,14px_1px,1px_14px]" />
        <p className="absolute inset-x-[7.5%] bottom-[8.5%] flex items-end justify-between gap-3 text-[10px] leading-none text-white/60">
          <span className="font-mono">{name}</span><span className="max-[420px]:hidden">Image or video</span>
        </p>
      </>}
    </div>
  );
}
