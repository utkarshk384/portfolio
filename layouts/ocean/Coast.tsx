import { useEffect, useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { TextureLoader, type Mesh, type Texture } from "three";
import { useThemeStore } from "@/src/stores";
import { viewHeight } from "./viewport";

// Both paintings share a horizon and skyline. Sample the paintings at
// different depths, keeping the shoreline fixed against the wave mesh.
const fragmentShader = `
  uniform sampler2D dayArt, nightArt;
  uniform float daylight, aspect, travel, shift, time;
  varying vec2 v;

  vec3 painting(vec2 uv) {
    vec2 st=vec2(uv.x,1.-uv.y);
    return mix(texture2D(nightArt,st,-.35).rgb,texture2D(dayArt,st,-.35).rgb,daylight);
  }

  void main(){
    vec2 p=vec2(v.x,1.-v.y);
    float portrait=1.-smoothstep(.5,1.65,aspect);
    float skyWidth=min(.98,aspect*.56);
    float lightX=mix(.734,.756,daylight);
    vec2 sky=vec2(lightX+(p.x-.74)*skyWidth+.003*shift,
                  mix(.207,.242,daylight)+.74*(p.y-.293-.27*travel*(1.-p.y)));
    sky.y+=.004*sin(time*.61);

    // More overscan on the nearer layer leaves room for pointer travel.
    float span=min(.965,.32+aspect*.39);
    // Anchor the house at 81% of the viewport width.
    vec2 ridge=vec2(.81+(p.x-.81)*span+.014*shift,
                    .75-(1.-p.y)*(.75+.08*portrait)*(1.+.14*travel));

    // Transition in open sky so the peaks and house move as one layer.
    float skyline=.82-.24*smoothstep(.24,.81,ridge.x);
    float depth=smoothstep(mix(skyline-.22,.335,portrait),skyline+.06*portrait,p.y);
    vec2 uv=mix(sky,ridge,depth);
    gl_FragColor=vec4(painting(uv),1.);
  }
`;

export function Coast({
  surface,
  paused,
}: {
  surface: RefObject<number>;
  paused: boolean;
}) {
  const [art, setArt] = useState<[Texture, Texture]>();
  useEffect(() => {
    // A missing painting is recoverable. Leave the CSS horizon in place
    // and let the rest of the scene keep rendering.
    const loader = new TextureLoader();
    let active = true;
    let loaded = 0;
    function ready() {
      if (active && ++loaded === 2) setArt([day, night]);
    }
    function failed() {
      active = false;
    }
    const day = loader.load("/dive/day-clear.webp", ready, undefined, failed);
    const night = loader.load("/dive/night-clear.webp", ready, undefined, failed);
    return () => {
      active = false;
      day.dispose();
      night.dispose();
    };
  }, []);

  return art ? (
    <Painting dayArt={art[0]} nightArt={art[1]} paused={paused} surface={surface} />
  ) : null;
}

function Painting({
  dayArt,
  nightArt,
  surface,
  paused,
}: {
  dayArt: Texture;
  nightArt: Texture;
  surface: RefObject<number>;
  paused: boolean;
}) {
  const dark = useThemeStore((s) => s.isDark);
  const [uniforms] = useState(() => ({
    dayArt: { value: dayArt },
    nightArt: { value: nightArt },
    daylight: { value: dark ? 0 : 1 },
    aspect: { value: 1 },
    travel: { value: 0 },
    shift: { value: 0 },
    time: { value: 0 },
  }));
  const sky = useRef<Mesh>(null);
  const mouse = useRef(0);
  useEffect(() => {
    function move(e: PointerEvent) {
      if (e.pointerType === "mouse")
        mouse.current = (e.clientX / window.innerWidth) * 2 - 1;
    }
    window.addEventListener("pointermove", move);
    const home = document.getElementById("home");
    home?.setAttribute("data-coast", "ready");
    return () => {
      window.removeEventListener("pointermove", move);
      home?.removeAttribute("data-coast");
    };
  }, []);
  useFrame(({ size }, delta) => {
    if (!sky.current) return;
    const view = viewHeight(size.height);
    const h = surface.current || view,
      w = size.width;
    const travel = window.scrollY / h;
    sky.current.visible = travel < 0.85;
    if (!sky.current.visible) return;
    const dt = Math.min(0.06, delta);
    const ease = paused ? 1 : 1 - Math.exp(-dt * 5);
    uniforms.shift.value +=
      ((paused ? 0 : mouse.current) - uniforms.shift.value) * ease;
    uniforms.daylight.value +=
      ((dark ? 0 : 1) - uniforms.daylight.value) * ease;
    uniforms.time.value += paused ? 0 : dt;
    uniforms.aspect.value = w / h;
    uniforms.travel.value = paused ? 0 : travel;
    sky.current.scale.set(w, 0.75 * h, 1);
    sky.current.position.set(w / 2, view + window.scrollY - 0.375 * h, 405);
  });
  return (
    <mesh ref={sky}>
      <planeGeometry />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={fragmentShader}
      />
    </mesh>
  );
}
