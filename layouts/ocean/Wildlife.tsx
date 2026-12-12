"use client";

import { useEffect, useRef } from "react";

import type { createWildlife } from "./wildlifeScene";

type Props = { section: string; paused: boolean };

export function Wildlife({ section, paused }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createWildlife>>();

  useEffect(() => () => scene.current?.dispose(), []);

  useEffect(() => {
    let cancelled = false;
    if (scene.current) {
      scene.current.update(section, paused);
    } else if (section !== "home") {
      // Keep Three out of the surface's initial bundle.
      import("./wildlifeScene").then(({ createWildlife }) => {
        if (cancelled || !canvas.current) return;
        scene.current = createWildlife(canvas.current);
        scene.current?.update(section, paused);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [section, paused]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: 2,
        pointerEvents: "none",
        visibility: section === "home" ? "hidden" : "visible",
      }}
    />
  );
}
