import * as T from "three";

import { overscan } from "./viewport";

// All layers use CSS pixel coordinates. The camera looks down -Z, so a
// pass through the reef is depth tested against the same rocks as the fish.
export function createReef(scene: T.Scene, mobile: boolean) {
  const root = new T.Group();
  scene.add(root);
  let seed = 73;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const uniforms = {
    t: { value: 0 },
    depth: { value: 0 },
    scroll: { value: 0 },
    day: { value: 0 },
  };
  const water = new T.Mesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `
      varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
      fragmentShader: `
      varying vec2 v;
      uniform float t,depth,scroll,day;
      float noise(float x) {
        return .5+.21*sin(x)+.14*sin(2.17*x+.7)+.09*sin(4.3*x)+.06*sin(12.3*x);
      }
      // Two submerged walls recede independently of the foreground shelves.
      // Sample the same continuous rock profile across every section boundary.
      float wall(float x, float y, float width) {
        float edge=width*(.33+noise(y*4.)+.22*noise(y*17.)+.06*noise(y*73.));
        return 1.-smoothstep(edge-.002,edge+.003,x);
      }
      void main(){
        float y=v.y+scroll*.12;
        float x=v.x-.32*y+.013*sin(4.*y+t*.28);
        float shaft=noise(x*25.+.45*sin(t*.33+9.*x))*noise(x*53.-t*.24);
        float sun=exp(-3.8*depth)*smoothstep(.0,1.25,v.x+.3*v.y);
        float haze=exp(-3.*length((v-vec2(.74,.57))*vec2(1.,.78)));
        vec3 c=mix(vec3(.013,.105,.18),vec3(.004,.021,.084),depth);
        c+=vec3(.018,.38,.49)*(haze*.65+sun*(.32+v.y*.41+shaft*.84));
        c+=vec3(.17,.36,.44)*shaft*sun*v.y*v.y;
        c+=vec3(.05,.07,.2)*haze*depth;
        c*=.78+.22*v.x+.12*day;
        c+=.011*(fract(sin(dot(gl_FragCoord.xy,vec2(32.1,76.5)))*41353.)-.5);
        float farY=v.y-scroll*.16;
        float nearY=v.y-scroll*.29;
        float farRock=wall(v.x,farY,.33)+wall(1.-v.x,farY+8.,.24);
        float nearRock=wall(v.x,nearY+3.,.20)+wall(1.-v.x,nearY+5.,.13);
        vec3 mist=vec3(.028,.23,.31)*(1.-.75*depth);
        c=mix(c,mist+c*.38,.48*farRock);
        c=mix(c,c*.38,.72*nearRock);
        float veil=.63-.42*smoothstep(.04,.84,v.x);
        gl_FragColor=vec4(c,veil+.09*farRock+.16*nearRock);
      }
    `,
    })
  );
  water.renderOrder = -10;
  water.position.z = -900;
  root.add(water);
  const light = new T.DirectionalLight(0xcaffff, 2.3);
  light.position.set(-4, 9, 3);
  root.add(light, new T.HemisphereLight(0xa0eaff, 0x533869, 1.5));

  const shape = new T.IcosahedronGeometry(1, 1);
  const attr = shape.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      y = attr.getY(i),
      z = attr.getZ(i);
    const k = 1 + 0.14 * Math.sin(13 * x + 5 * y + z * 6);
    attr.setXYZ(i, x * k, Math.min(0.66, y * k), z * k);
  }
  shape.computeVertexNormals();
  const basalt = new T.MeshLambertMaterial({});
  // The branches overlap at the joints and are viewed side-on.
  const branch = new T.CylinderGeometry(0.66, 1, 1, mobile ? 4 : 6, 1, mobile);
  const enamel = new T.MeshLambertMaterial({});
  const pen = new T.Object3D();
  const tint = new T.Color();
  function shelf(near: boolean, index: number) {
    const rocks = new T.InstancedMesh(shape, basalt, 30);
    const fans = new T.InstancedMesh(branch, enamel, 512);
    const group = new T.Group();
    group.add(rocks, fans);
    root.add(group);
    const sign = index % 3 === 1 ? -1 : 1;
    for (let i = 0; i < rocks.count; i++) {
      const u = random();
      const scale = 0.025 + random() * 0.089;
      pen.position.set(u * 0.29, -0.22 * u + random() * 0.072, random() * 0.05);
      pen.scale.set(scale * 1.36, scale * (1.1 + random()), scale * 0.46);
      pen.rotation.set(0.14, random(), 0.1 + random() * 0.46);
      pen.updateMatrix();
      rocks.setMatrixAt(i, pen.matrix);
      rocks.setColorAt(
        i,
        tint
          .setHex(near ? 0x133754 : 0x155076)
          .multiplyScalar(0.36 + random() * 0.78)
      );
    }
    let count = 0;
    function grow(
      x: number,
      y: number,
      z: number,
      angle: number,
      len: number,
      n: number,
      hue: number
    ) {
      const dx = Math.sin(angle) * len,
        dy = Math.cos(angle) * len;
      pen.position.set(x + dx * 0.5, y + dy * 0.5, z);
      pen.rotation.set(0, 0, -angle);
      pen.scale.set(len * 0.14, len * 1.22, len * 0.14);
      pen.updateMatrix();
      fans.setMatrixAt(count, pen.matrix);
      fans.setColorAt(count++, tint.setHex(hue).multiplyScalar(1.6 - n * 0.22));
      if (n) {
        grow(
          x + dx,
          y + dy,
          z,
          angle * 0.68 + 0.17 + random() * 0.72,
          len * 0.77,
          n - 1,
          hue
        );
        grow(
          x + dx,
          y + dy,
          z + 0.001,
          angle * 0.68 - 0.17 - random() * 0.72,
          len * 0.8,
          n - 1,
          hue
        );
      }
    }
    if (near)
      for (let i = 0; i < 8; i++) {
        const u = random();
        grow(
          0.21 * u,
          0.036 - 0.15 * u,
          0.083,
          random() - 0.3,
          0.018 + random() * 0.046,
          5,
          [0xff5949, 0xffb332, 0xb75bba, 0x27cdb2, 0xec5287][(index + i) % 5]
        );
      }
    fans.count = count;
    fans.visible = near;
    return { group, sign, near, index, rocks, fans };
  }
  const shelves = Array.from({ length: 14 }, (_, i) =>
    shelf(i < 8, i < 8 ? i : i - 8)
  );
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute(
    "position",
    new T.Float32BufferAttribute(Array.from({ length: 1500 }, random), 3)
  );
  const dust = new T.Points(
    dustGeo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      uniform float t,scroll;
      varying float alpha;
      void main(){
        vec2 p=position.xy;
        p.x+=.014*sin(6.*p.y+t*.21);
        p.y=fract(p.y+t*.009+scroll*(.12+.26*position.z));
        gl_Position=vec4(p*2.-1.,.38-position.z*.65,1.);
        gl_PointSize=1.+2.3*position.z;
        alpha=.15+.4*position.z;
      }`,
      fragmentShader: `varying float alpha;
      void main(){gl_FragColor=vec4(.6,.96,1.,alpha*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}`,
    })
  );
  dust.frustumCulled = false;
  root.add(dust);
  let offsetY = 0;
  return {
    draw(
      w: number,
      h: number,
      y: number,
      depth: number,
      dt: number,
      paused: boolean
    ) {
      if (!paused) offsetY = y;
      dust.visible = !paused;
      uniforms.t.value += dt;
      uniforms.depth.value = depth;
      uniforms.day.value =
        document.documentElement.dataset.theme === "light" ? 1 : 0;
      uniforms.scroll.value = offsetY / h;
      // Cover the overscan bands above and below the viewport.
      water.scale.set(w, h + 2 * overscan, 1);
      water.position.set(w / 2, h / 2, -900);
      light.intensity = 2.5 - depth * 1.8;
      for (const { group, sign, near, index } of shelves) {
        const scale = Math.min(w, h * 1.32) * (near ? 1 : 1.52);
        const step = Math.max(h * 0.52, scale * 0.47);
        const loop = step * (near ? 8 : 6);
        const offset =
          offsetY * (near ? 0.77 : 0.37) - index * step + (near ? 0.32 : 0.56) * h;
        const top = ((((offset + h) % loop) + loop) % loop) - h;
        group.visible = top > -scale * 0.46 && top < h + scale * 0.54;
        group.scale.set(sign * scale, scale, Math.min(320, scale));
        const inset = (near ? 0.055 : 0.09) + 0.064 * Math.sin(index * 4);
        group.position.set(
          sign > 0 ? w - scale * inset : scale * inset,
          top,
          near ? 235 : -460
        );
      }
    },
    dispose() {
      scene.remove(root);
      for (const { rocks, fans } of shelves) {
        rocks.dispose();
        fans.dispose();
      }
      for (const resource of [
        shape,
        basalt,
        branch,
        enamel,
        water.geometry,
        water.material,
        dustGeo,
        dust.material,
      ])
        resource.dispose();
    },
  };
}
