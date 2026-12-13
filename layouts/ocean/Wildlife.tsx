"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { useThemeStore } from "@/src/stores";
import { createWildlife } from "./wildlifeScene";
import { Coast } from "./Coast";
import { Surf } from "./Surf";
import { createReef } from "./reef";
import { overscan, viewHeight } from "./viewport";

type OceanProps = { paused: boolean };

type SceneProps = OceanProps & {
  mobile: boolean;
  frame: RefObject<HTMLDivElement>;
};

function Ocean({ paused, mobile, frame }: SceneProps) {
  const { scene, invalidate, size } = useThree();
  const dark = useThemeStore((state) => state.isDark);
  const animals = useRef<ReturnType<typeof createWildlife>>();
  const reef = useRef<ReturnType<typeof createReef>>();
  const surface = useRef(0);

  useEffect(() => {
    const home = document.getElementById("home")!;
    const observer = new ResizeObserver(update);
    function update() {
      surface.current = home.offsetHeight;
      invalidate();
    }
    observer.observe(home);
    observer.observe(document.body);
    const life = (animals.current = createWildlife(scene, invalidate));
    const landscape = (reef.current = createReef(scene, mobile));
    update();
    return () => {
      observer.disconnect();
      life.dispose();
      landscape.dispose();
    };
  }, [scene, invalidate, mobile]);

  useEffect(() => invalidate(), [size, paused, dark, invalidate]);

  useFrame(({ camera, size }, delta) => {
    const scroll = window.scrollY;
    const view = viewHeight(size.height);
    // Place the canvas over the viewport in the same frame as the draw. Until
    // the next draw it scrolls with the page instead of lagging behind it.
    // Stop at the end of the content so the canvas never extends the page.
    const main = document.querySelector("main");
    const end = main ? main.getBoundingClientRect().bottom + scroll : Infinity;
    const top = Math.min(scroll - overscan, end - size.height);
    if (frame.current) {
      frame.current.style.transform = `translate3d(0, ${top}px, 0)`;
    }
    // Keep projection and scene coordinates in sync even on the first resized
    // frame. Scene y runs up from the viewport's bottom edge.
    camera.position.set(
      size.width / 2,
      view + scroll - top - size.height / 2,
      1000
    );
    const y = scroll - surface.current;
    const depth = Math.max(
      0,
      y / Math.max(1, document.body.scrollHeight - surface.current - view)
    );
    const moving = !paused;
    const dt = moving ? Math.min(delta, 0.055) : 0;
    reef.current?.draw(size.width, view, y, depth, dt, paused);
    animals.current?.draw(size.width, view, dt, moving ? delta : 0);
    if (moving) invalidate();
  });
  return (
    <>
      <Coast paused={paused} surface={surface} />
      <Surf mobile={mobile} paused={paused} surface={surface} />
    </>
  );
}

// Canvas forwards renderer errors to its React parent. Keep the CSS scene
// and all page content mounted if this optional enhancement fails.
export class Wildlife extends Component<OceanProps> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : <Renderer {...this.props} />;
  }
}

function Renderer(props: OceanProps) {
  const [mobile, setMobile] = useState<boolean>();
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const probe = document.createElement("canvas").getContext("webgl2");
    if (probe) setMobile(window.matchMedia("(pointer: coarse)").matches);
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
  }, []);
  if (mobile === undefined) return null;
  // Use the large viewport throughout a toolbar animation. Otherwise Safari
  // resizes the drawing buffer and repositions every reef shelf.
  const viewport = CSS.supports("height", "100lvh") ? "100lvh" : "100vh";
  // A fixed canvas lags the page during touch and momentum scrolling because
  // the compositor moves the document between renders. Position the canvas in
  // the document instead and move it back over the viewport on each render.
  return (
    <div
      aria-hidden="true"
      ref={frame}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: "100%",
        height: `calc(${viewport} + ${2 * overscan}px)`,
        zIndex: 1,
        pointerEvents: "none",
        willChange: "transform",
      }}
    >
      <Canvas
        orthographic
        flat
        frameloop="demand"
        resize={{ scroll: false }}
        gl={{ antialias: !mobile }}
        dpr={[1, mobile ? 1.5 : 2]}
        camera={{ near: 1, far: 2000, position: [0, 0, 1000] }}
      >
        <Ocean {...props} mobile={mobile} frame={frame} />
      </Canvas>
    </div>
  );
}
