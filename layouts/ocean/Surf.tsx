import { useState, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { BackSide, type Mesh } from "three";
import { useThemeStore } from "@/src/stores";
import { viewHeight } from "./viewport";

// A projected grid keeps most of the vertices near the viewer. The simulated
// surface uses metres and seconds, then projects into the reef's pixel camera.
const vertexShader = `
  uniform float clockTime, aspect;
  varying vec3 world, slope;
  varying vec2 screen;
  varying float compression;

  // Accumulate orbital displacement and both horizontal partial derivatives.
  void swell(vec2 origin, vec2 heading, float lengthM, float steepness,
             float phase, inout vec3 offset, inout vec3 dx, inout vec3 dz) {
    vec2 dir = normalize(heading);
    float k = 6.2831853 / lengthM;
    float angle = k*dot(origin,dir) - sqrt(9.81*k)*clockTime + phase;
    float s = sin(angle), c = cos(angle);
    offset += (steepness/k)*vec3(dir.x*c, s, dir.y*c);
    vec3 gradient = steepness*vec3(-dir.x*s, c, -dir.y*s);
    dx += dir.x*gradient;
    dz += dir.y*gradient;
  }

  void main() {
    float proximity = uv.y;
    float invRange = .12 + .88*proximity;
    float distanceM = 14./invRange;
    float span = max(aspect,.78);
    vec2 origin = vec2((uv.x-.5)*span*1.22, -1.)*distanceM;
    vec3 motion = vec3(0.);
    vec3 dx = vec3(1.,0.,0.), dz = vec3(0.,0.,1.);
    // Fade short waves before their wavelength falls below the grid spacing.
    float far = smoothstep(.0,.17,proximity);
    float mid = smoothstep(.05,.38,proximity);
    float close = smoothstep(.23,.64,proximity);
    swell(origin,vec2(.48,1.),16.4,.26*far,.3,motion,dx,dz);
    swell(origin,vec2(-.68,1.),10.1,.21*far,2.7,motion,dx,dz);
    swell(origin,vec2(.12,1.),6.3,.15*mid,1.3,motion,dx,dz);
    swell(origin,vec2(1.,.36),4.1,.115*mid,4.8,motion,dx,dz);
    swell(origin,vec2(-.34,1.),2.58,.085*close,2.,motion,dx,dz);
    swell(origin,vec2(.84,.68),1.57,.06*close,5.6,motion,dx,dz);

    world = vec3(origin.x,0.,origin.y)+motion;
    slope = cross(dz,dx);
    // Horizontal area contracts where the orbits converge at a crest.
    compression = 1.-slope.y;
    float x = .5+world.x/(-world.z*span);
    float wash = smoothstep(.57,.93,x)*(.013+.0015*sin(x*91.+clockTime));
    float y = .728+wash*exp(-24.*proximity)
              + (8.8-world.y)/(-world.z) - 8.8*.12/14.;
    screen = vec2(x,y);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(x,-y,110.+world.z,1.);
  }
`;

const fragmentShader = `
  uniform float clockTime, daylight, aspect;
  varying vec3 world, slope;
  varying vec2 screen;
  varying float compression;

  float hash(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }

  void main() {
    float t = clockTime;
    float shore = max(0.,screen.y-.728-.013*smoothstep(.57,.93,screen.x));
    vec2 patchUV = world.xz*vec2(2.7,5.2)-vec2(.63,1.08)*t;
    float footprint = length(fwidth(world.xz));
    float detail = 1.-smoothstep(.035,.32,footprint);
    float grain = noise(patchUV)-.5;
    float fine = noise(patchUV*3.41+vec2(.91*t,-t))-.5;
    vec2 ripple = vec2(grain+fine, noise(patchUV.yx*1.71+t*.38)-.5);
    // Coarser wind ripples remain visible past the fine noise cutoff.
    vec2 windUV = world.xz*vec2(1.1,1.9)-vec2(.37,1.21)*t;
    vec2 wind = vec2(noise(windUV),noise(windUV.yx+6.5))-.5;
    ripple = ripple*.18*detail + wind*.24*(1.-smoothstep(.18,1.6,footprint));
    vec3 n = normalize(slope+vec3(ripple.x,0.,ripple.y));
    vec3 eye = normalize(vec3(0.,8.8,0.)-world);
    vec3 light = normalize(vec3(.25*max(aspect,.78),.35,-1.));
    vec3 reflected = reflect(-eye,n);
    float fresnel = .022+.978*pow(1.-clamp(dot(eye,n),0.,1.),5.);
    vec3 horizon = mix(vec3(.17,.32,.52),vec3(.97,.75,.65),daylight);
    vec3 zenith = mix(vec3(.025,.09,.24),vec3(.18,.61,.96),daylight);
    vec3 sky = mix(horizon,zenith,smoothstep(.0,.61,abs(reflected.y)));
    vec3 deep = mix(vec3(.004,.058,.15),vec3(.005,.20,.36),daylight);
    vec3 clear = mix(vec3(.008,.31,.43),vec3(.015,.67,.74),daylight);
    float height = smoothstep(-.85,1.05,world.y);
    float transmission = height*height*(.32+.68*max(0.,dot(-eye,light)));
    vec3 water = mix(deep,clear,.15+transmission*.83);
    vec3 color = mix(water,sky,fresnel);

    float alignment = clamp(dot(reflected,light),0.,1.);
    vec3 glint = mix(vec3(.68,.84,1.),vec3(1.,.84,.54),daylight);
    color += glint*(.29*pow(alignment,32.)+1.65*pow(alignment,430.));
    float foam = smoothstep(.395,.62,compression+detail*(.25*grain+.16*fine));
    float spray = smoothstep(.57,.84,screen.x)*exp(-shore*96.);
    foam = max(foam,spray*(.8+.2*grain));
    color = mix(color,mix(vec3(.49,.75,.87),vec3(.96,1.,1.),daylight),foam);
    color = mix(color,horizon,.48*exp(-shore*75.));
    color += glint*.23*exp(-shore*22.-abs(screen.x-.75)*18.);
    gl_FragColor = vec4(color,1.-smoothstep(.93,1.13,screen.y));
  }
`;

export function Surf({
  mobile,
  paused,
  surface,
}: {
  mobile: boolean;
  paused: boolean;
  surface: RefObject<number>;
}) {
  const mesh = useRef<Mesh>(null);
  const dark = useThemeStore((state) => state.isDark);
  const [uniforms] = useState(() => ({
    clockTime: { value: 0 },
    aspect: { value: 1 },
    daylight: { value: dark ? 0 : 1 },
  }));
  useFrame(({ size }, delta) => {
    if (!mesh.current) return;
    const view = viewHeight(size.height);
    const height = surface.current || view;
    mesh.current.visible = window.scrollY < height * 1.14;
    if (!mesh.current.visible) return;
    mesh.current.position.set(0, view + window.scrollY, 840);
    mesh.current.scale.set(size.width, height, 1);
    uniforms.aspect.value = size.width / height;
    const dt = Math.min(0.06, delta);
    if (!paused) uniforms.clockTime.value += dt;
    uniforms.daylight.value +=
      ((dark ? 0 : 1) - uniforms.daylight.value) *
      (paused ? 1 : 1 - Math.exp(-dt * 5));
  });
  return (
    <mesh ref={mesh} frustumCulled={false} renderOrder={5}>
      <planeGeometry args={mobile ? [1, 1, 120, 88] : [1, 1, 240, 144]} />
      <shaderMaterial
        transparent
        side={BackSide}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
      />
    </mesh>
  );
}
