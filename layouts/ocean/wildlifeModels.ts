import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
type Section = [number, number, number, number];
type Rib = [number, number, number, number, number, number];

const ink = 0x061627;
const gold = 0xffbb59;
const pearl = 0xffefcd;

// Model space is nose-right, about 100 units long. Loft elliptical cross
// sections for the body, then horizontal ribs for swept, tapered fins.
function sculpt() {
  const parts: THREE.BufferGeometry[] = [];

  function paint(
    geometry: THREE.BufferGeometry,
    tint: number | ((p: THREE.Vector3) => number)
  ) {
    const positions = geometry.getAttribute("position");
    const colors = [];
    const point = new THREE.Vector3();
    const color = new THREE.Color();
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i);
      color.setHex(typeof tint === "number" ? tint : tint(point));
      colors.push(color.r, color.g, color.b);
    }
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.deleteAttribute("uv");
    parts.push(geometry);
  }

  function loft(
    count: number,
    sides: number,
    point: (i: number, c: number, s: number) => Point
  ) {
    const positions = [];
    const indices = [];
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * Math.PI * 2;
        positions.push(...point(i, Math.cos(a), Math.sin(a)));
        if (!i) continue;
        const b = i * sides + j;
        const next = i * sides + ((j + 1) % sides);
        indices.push(b - sides, next - sides, b, b, next - sides, next);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function body(
    rows: Section[],
    tint: Parameters<typeof paint>[1],
    sides = 24
  ) {
    paint(
      loft(rows.length, sides, (i, c, s) => {
        const [x, y, height, width] = rows[i];
        return [x, y + c * height, s * width];
      }),
      tint
    );
  }

  function fin(rows: Rib[]) {
    const geometry = loft(rows.length, 8, (i, c, s) => {
      const [x, y, z, length, width] = rows[i];
      return [x + c * length, y, z + s * width];
    });
    const colors = rows.flatMap((row) => {
      const color = new THREE.Color(row[5]);
      return Array(8).fill(color.toArray()).flat();
    });
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    parts.push(geometry);
  }

  function oval(center: Point, radii: Point, tint: number) {
    paint(
      new THREE.SphereGeometry(1, 12, 8).scale(...radii).translate(...center),
      tint
    );
  }

  function stroke(points: Point[], radius: number, tint: number) {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p))
    );
    paint(
      new THREE.TubeGeometry(curve, points.length * 3, radius, 5, false),
      tint
    );
  }

  function eye(x: number, y: number, z: number, r: number, side: number) {
    oval([x, y, side * z], [r, r, r * 0.5], gold);
    oval(
      [x + r * 0.07, y, side * (z + r * 0.15)],
      [r * 0.83, r * 0.84, r * 0.53],
      ink
    );
    oval(
      [x + r * 0.3, y + r * 0.36, side * (z + r * 0.61)],
      [r * 0.2, r * 0.2, r * 0.1],
      pearl
    );
  }

  function finish() {
    const geometry = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    return geometry;
  }

  return { body, fin, oval, stroke, eye, finish };
}

export function reefShark() {
  const { body, fin, stroke, eye, oval, finish } = sculpt();
  const lower = sculpt();
  const blue = 0x487d9d;
  const slate = 0x24547b;
  const silver = 0xa0c6c9;
  body(
    [
      [-37, 1, 0, 0],
      [-34, 1, 2.1, 1.45],
      [-30, 0.6, 1.7, 1.4],
      [-22, 0, 3.1, 2.5],
      [-14, 0, 4.6, 3.6],
      [-6, 0, 6.1, 4.9],
      [4, 0.25, 7.7, 6.3],
      [12, 0.4, 8.35, 7.2],
      [19, 0.25, 8.1, 7.45],
      [26, 0, 7.35, 7.1],
      [30, -0.1, 6.7, 6.8],
      [34, 0.75, 5.1, 6.3],
      [38, 0.85, 3.95, 5.75],
      [42, 0.2, 3.25, 4.9],
      [46, -0.4, 2.4, 3.6],
      [49, -0.55, 1.05, 1.8],
      [50, -0.6, 0, 0],
    ],
    ({ x, y }) => {
      const line = y + 1.7 - x * 0.015 + 0.32 * Math.sin(x * 0.8);
      return line < -0.45
        ? 0xd2dfce
        : line < 0.4
        ? silver
        : y > 5
        ? 0x628fab
        : blue;
    },
    36
  );
  fin([
    [7, 6, 0, 9, 1.4, blue],
    [6, 9, 0, 6.5, 1, blue],
    [4, 13, 0, 4.3, 0.65, slate],
    [1.6, 16.6, 0, 2.6, 0.4, ink],
    [-1.8, 19.2, 0, 0.1, 0.1, ink],
  ]);
  fin([
    [-20, 2, 0, 4.5, 0.7, blue],
    [-21, 5.5, 0, 1.6, 0.35, slate],
    [-22.5, 7, 0, 0, 0, ink],
  ]);
  fin([
    [-21, -2, 0, 3.6, 0.6, silver],
    [-24, -5.4, 0, 0, 0, slate],
  ]);
  // Unequal caudal lobes and the terminal notch of a blacktip.
  fin([
    [-43, -11, 0, 0, 0, ink],
    [-40.5, -9, 0, 2, 0.3, ink],
    [-37, -4, 0, 3, 0.75, blue],
    [-35, 1, 0, 3.4, 1.3, blue],
    [-38, 6, 0, 3.7, 0.85, blue],
    [-42, 12, 0, 2.6, 0.5, blue],
    [-45, 15, 0, 1.5, 0.3, ink],
    [-45.8, 16, 0, 1.9, 0.25, ink],
    [-50, 19.5, 0, 0, 0, ink],
  ]);
  // Overlap the cheek at the hinge so the jaw stays attached as it drops.
  lower.body(
    [
      [27, -4, 0, 0],
      [31, -4.1, 2.6, 5.5],
      [35, -3.7, 2.3, 5.1],
      [40, -3.35, 1.65, 4],
      [44, -3, 1, 2],
      [45, -2.8, 0, 0],
    ],
    ({ y }) => (y > -2.95 ? 0x451c2b : 0xd2dfce)
  );
  lower.oval([37, -2.5, 0], [7, 1.15, 4.3], 0x451c2b);
  for (const s of [-1, 1]) {
    fin([
      [18, -2, s * 5.1, 6, 1.4, slate],
      [14, -4.2, s * 10, 6, 1.4, blue],
      [9, -6, s * 15, 4.7, 1, blue],
      [2, -8, s * 20, 2.8, 0.7, slate],
      [-4, -9.5, s * 23, 0, 0, ink],
    ]);
    fin([
      [-9, -3, s * 2, 4.4, 1, silver],
      [-12, -5, s * 5, 2.3, 0.8, blue],
      [-16, -6, s * 7, 0, 0, ink],
    ]);
    for (let i = 0; i < 5; i++) {
      const x = 20 + i * 1.5;
      const z = s * (7.45 - i * 0.1);
      stroke(
        [
          [x, 2.3, z * 0.96],
          [x - 0.8, 0, z],
          [x - 0.35, -2.8, z * 0.94],
        ],
        0.2,
        slate
      );
    }
    eye(37.6, 0.8, 5.68, 1.03, s);
    oval([45.4, -1.05, s * 3.73], [0.6, 0.22, 0.17], ink);
    for (let i = 0; i < 5; i++) {
      const x = 35 + i * 2;
      const z = s * (3.7 - i * 0.42);
      lower.fin([
        [x, -2.9, z, 0.8, 0.36, pearl],
        [x - 0.35, -1.1, z, 0, 0, pearl],
      ]);
    }
    lower.stroke(
      [
        [32, -3.25, s * 5.45],
        [36, -3, s * 4.95],
        [40, -2.95, s * 4],
        [45, -2.8, 0],
      ],
      0.22,
      ink
    );
  }
  const hinge = new THREE.Vector3(31, -3, 0);
  return {
    head: finish(),
    jaw: lower.finish().translate(-hinge.x, -hinge.y, 0),
    hinge,
  };
}

export function reefFish() {
  const { body, fin, oval, finish } = sculpt();
  const white = 0xffefd3;
  const amber = 0xffb644;
  body(
    [
      [-31, 0, 0, 0],
      [-26, 0, 4, 3],
      [-12, 1, 10, 6],
      [0, 1, 15, 9],
      [9, 1, 16, 9],
      [20, 1, 14, 8],
      [31, 1, 10, 6],
      [42, 0, 0, 0],
    ],
    ({ y }) => (y < -4 ? white : y > 9 ? 0xffd86d : 0xff9953),
    10
  );
  for (const s of [-1, 1]) {
    fin([
      [-30, 0, 0, 6, 2, amber],
      [-37, s * 8, 0, 7, 1, amber],
      [-48, s * 16, 0, 0, 0, white],
    ]);
    fin([
      [0, s * 10, 0, 15, 1.5, amber],
      [-12, s * 20, 0, 0, 0, white],
    ]);
    oval([26, 4, s * 6.6], [2.8, 2.8, 1.3], ink);
  }
  return finish();
}

export function anglerfish() {
  const { body, fin, stroke, oval, eye, finish } = sculpt();
  const jaw = sculpt();
  const violet = 0x553f70;
  const coral = 0xe47b51;
  const dusk = 0x202c58;
  body(
    [
      [-35, -4, 0, 0],
      [-31, -4, 4, 4],
      [-20, -3, 8, 7],
      [-10, -1, 13, 10],
      [0, 0, 16, 13],
      [12, 1, 18, 15],
      [19, 2, 17, 15],
      [25, 5, 13, 13],
      [32, 9, 7.2, 10],
      [38, 10, 3.5, 7],
      [42, 9, 0, 0],
    ],
    ({ x, y }) =>
      y > 13 ? (x > 21 ? coral : violet) : y < -5 ? dusk : 0x413562
  );
  jaw.body(
    [
      [6, -9, 0, 0],
      [14, -9, 7, 10],
      [23, -9, 6.5, 13],
      [30, -7, 5, 11],
      [38, -4, 3, 8],
      [43, -1.5, 1.6, 4],
      [44, -1, 0, 0],
    ],
    ({ y }) => (y > -4 ? coral : violet)
  );
  for (const s of [-1, 1]) {
    fin([
      [-40, -4, 0, 11, 1.6, violet],
      [-41, -4 + s * 5, 0, 10, 1.4, violet],
      [-45, -4 + s * 11, 0, 7, 0.8, dusk],
      [-43, -4 + s * 14, 0, 0, 0, coral],
    ]);
    fin([
      [6, 1, s * 12, 5, 1, coral],
      [-2, -3, s * 16, 7, 1, violet],
      [-7, -9, s * 18, 9, 0.8, violet],
      [-8, -14, s * 19, 0, 0, coral],
    ]);
    for (let i = 0; i < 5; i++) {
      stroke(
        [
          [-30, -4, s],
          [-41, -4 + s * (i * 2 + 1), s * 1.6],
          [-50 + i, -4 + s * (i * 2.5 + 1), s * 1.2],
        ],
        0.33,
        coral
      );
      stroke(
        [
          [5, 0, s * 13],
          [-2 - i, -4, s * 17],
          [-5 - i * 2, -10.4, s * 19],
        ],
        0.34,
        coral
      );
      const x = 27 + i * 3.25;
      const z = s * (11.4 - i * 1.75);
      const y = 1.4 + i * 1.6;
      fin([
        [x, y + 1, z, 0.9, 0.65, gold],
        [x - 0.9, y - 2.2 - (i % 2), z, 0, 0, pearl],
      ]);
      jaw.fin([
        [x + 1, y - 6, z, 0.75, 0.6, gold],
        [x + 0.4, y - 3.1 + (i % 2), z, 0, 0, pearl],
      ]);
    }
    stroke(
      [
        [22, -4, s * 12.6],
        [31, 4, s * 8.5],
        [38, 7, s * 4.8],
        [41, 8, 0],
      ],
      0.75,
      coral
    );
    jaw.stroke(
      [
        [22, -4, s * 12.4],
        [33, -3, s * 9.8],
        [42, 0, 0],
      ],
      0.84,
      coral
    );
    eye(21, 10, 12.25, 4.25, s);
    for (let i = 0; i < 9; i++) {
      const x = i * 4 - 22;
      oval(
        [x, 2 + 2 * Math.sin(i * 0.8), s * (6 + i * 1.15)],
        [0.72, 0.62, 0.66],
        gold
      );
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = i * 6 - 16;
    const y = 7 + i * 2.75;
    fin([
      [x, y - 3, 0, 5, 1.5, dusk],
      [x - 3, y + 3, 0, 2, 0.75, violet],
      [x - 7, y + 6, 0, 0, 0, coral],
    ]);
  }
  stroke(
    [
      [12, 17, 0],
      [17, 29, 0],
      [30, 39, 0],
      [44, 39, 0],
      [53, 32, 0],
      [55, 24, 0],
    ],
    0.56,
    gold
  );
  oval([55, 24, 0], [2.85, 3.5, 2.85], pearl);
  return { head: finish(), jaw: jaw.finish().translate(-20, 4, 0) };
}

// A travelling wave bends the entire tail including all fin attachments.
// The head stays rigid, so eyes, teeth and the lure retain their shape.
export function swimMaterial(kind: "shark" | "angler" | "school") {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
    uniforms: {
      phase: { value: 0 },
      light: { value: 1 },
      wave: { value: kind === "school" ? 15 : kind === "angler" ? 8 : 12 },
    },
    vertexShader: `
      uniform float phase, wave;
      varying vec3 paint, surface, local;
      void main() {
        vec3 p = position;
        paint = color;
        float t = phase;
        #ifdef USE_INSTANCING
          t += instanceMatrix[3].z;
          paint *= instanceColor;
        #endif
        float bend = clamp((12.0-p.x)/62.0, 0.0, 1.0);
        float a = t - 4.3*bend;
        p.z += wave * bend*bend * sin(a);
        p.y += 1.6 * bend*bend * cos(a);
        vec3 n = normal;
        n.x += n.z * wave/62.0 * bend * (2.0*sin(a)-4.3*bend*cos(a));
        local = position;
        vec4 world = vec4(p, 1.);
        #ifdef USE_INSTANCING
          world = instanceMatrix * world;
          n = mat3(instanceMatrix) * n;
        #endif
        surface = normalize(normalMatrix*n);
        gl_Position = projectionMatrix * modelViewMatrix * world;
      }
    `,
    fragmentShader: `
      varying vec3 paint, surface, local;
      uniform float light, phase;
      void main() {
        vec3 n = normalize(surface) * (gl_FrontFacing ? 1. : -1.);
        float rim = pow(max(0., 1. - abs(n.z)), 2.5);
        float sun = max(0., dot(n, normalize(vec3(.42,.84,.34))));
        vec3 rgb = paint * (vec3(.42,.53,.68) + sun * vec3(.86,.79,.65));
        rgb += rim * vec3(.09,.29,.36) * (.35 + sun);
        ${
          kind === "shark"
            ? `
        vec2 uv = local.xz * .58 + local.y * .21;
        uv += .18 * sin(uv.yx * 2.3 + phase * .27);
        float t = phase * .18;
        float caustic = sin(uv.x + sin(uv.y + t)) + cos(uv.y * 1.3 + cos(uv.x*.51 - t));
        rgb += vec3(1.,.66,.19) * smoothstep(.69,1.,1.-abs(caustic)) * pow(sun, 2.) * .94;
        `
            : kind === "angler"
            ? `
        float fleck = sin(local.x * 1.6 + sin(local.y * 1.1)) * cos(local.y * 2.5 + local.z);
        rgb += vec3(.38,.16,.08) * smoothstep(.77,1.,fleck) * (.27 + sun);
        float glow = 1. - smoothstep(0., 46., distance(local, vec3(55.,24.,0.)));
        rgb += vec3(1.,.41,.09) * glow * glow * (.3 + sun);
        if(local.x > 51. && local.y > 19.) rgb = vec3(1.,.93,.61);
        `
            : `rgb += paint * .13;`
        }
        gl_FragColor = vec4(mix(vec3(.003,.031,.063), rgb, light), 1.);
        #include <colorspace_fragment>
      }
    `,
  });
}
