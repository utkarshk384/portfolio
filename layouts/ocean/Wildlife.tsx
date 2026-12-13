"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, useEffect, useRef, useState } from "react";
import { useThemeStore } from "@/src/stores";
import { createWildlife } from "./wildlifeScene";
import { Coast } from "./Coast";
import { Surf } from "./Surf";
import { createReef } from "./reef";

type OceanProps = { paused: boolean };

function Ocean({ paused }: OceanProps) {
  const { scene, camera, invalidate, size } = useThree();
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
    const landscape = (reef.current = createReef(scene));
    update();
    return () => {
      observer.disconnect();
      life.dispose();
      landscape.dispose();
    };
  }, [scene, invalidate]);

  useEffect(() => {
    camera.position.set(size.width / 2, size.height / 2, 1000);
    invalidate();
  }, [camera, size, paused, dark, invalidate]);

  useFrame((_, delta) => {
    const y = window.scrollY - surface.current;
    const depth = Math.max(
      0,
      y /
        Math.max(1, document.body.scrollHeight - surface.current - size.height)
    );
    const moving = !paused;
    const dt = moving ? Math.min(delta, 0.055) : 0;
    reef.current?.draw(size.width, size.height, y, depth, dt, paused);
    animals.current?.draw(size.width, size.height, dt, moving ? delta : 0);
    if (moving) invalidate();
  });
  return (
    <>
      <Coast paused={paused} surface={surface} />
      <Surf paused={paused} surface={surface} />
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
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    const probe = document.createElement("canvas").getContext("webgl2");
    setSupported(!!probe);
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
  }, []);
  if (!supported) return null;
  return (
    <div
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, zIndex: 1, pointerEvents: "none" }}
    >
      <Canvas
        orthographic
        flat
        frameloop="demand"
        gl={{ antialias: true }}
        dpr={[1, 2]}
        camera={{ near: 1, far: 2000, position: [0, 0, 1000] }}
      >
        <Ocean {...props} />
      </Canvas>
    </div>
  );
}
