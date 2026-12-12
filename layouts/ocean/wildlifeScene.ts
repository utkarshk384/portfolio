import * as THREE from "three";

import {
  anglerfish,
  reefFish,
  reefShark,
  swimMaterial,
} from "./wildlifeModels";

const { clamp, damp } = THREE.MathUtils;
const { sin, cos, PI } = Math;
const control =
  'a,button,input,select,textarea,summary,video,iframe,[role="button"],[role="dialog"],[contenteditable],[tabindex]';

function glowSprite() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#ffffd2");
  gradient.addColorStop(0.12, "#ffcc63cc");
  gradient.addColorStop(0.38, "#ff982557");
  gradient.addColorStop(1, "#ff831000");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(canvas),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    })
  );
}

export function createWildlife(canvas: HTMLCanvasElement) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
  } catch {
    // The illustrated background remains visible when WebGL is unavailable.
    return;
  }
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, 1, 2000);
  camera.position.z = 1000;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = window.matchMedia("(any-pointer: fine)");
  const shark = new THREE.Mesh(reefShark(), swimMaterial("shark"));
  const distant = new THREE.Mesh(shark.geometry, swimMaterial("shark"));
  const model = anglerfish();
  const angler = new THREE.Mesh(model.head, swimMaterial("angler"));
  const jaw = new THREE.Mesh(model.jaw, angler.material);
  jaw.position.set(20, -4, 0);
  const glow = glowSprite();
  glow.position.set(55, 24, 0);
  angler.add(jaw, glow);

  const fish = Array.from({ length: 16 }, (_, i) => ({
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    vx: 0,
    vy: 0,
    seed: i * 2.39996,
    yaw: 0,
    fleeUntil: 0,
  }));
  const school = new THREE.InstancedMesh(
    reefFish(),
    swimMaterial("school"),
    fish.length
  );
  school.frustumCulled = false;
  school.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const color = new THREE.Color();
  const transform = new THREE.Object3D();
  scene.add(shark, distant, angler, school);

  const ring = new THREE.RingGeometry(0.88, 1, 24);
  const bubbles = Array.from({ length: 24 }, () => {
    const mesh = new THREE.Mesh(
      ring,
      new THREE.MeshBasicMaterial({
        color: 0xadf7ff,
        transparent: true,
        depthWrite: false,
      })
    );
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, age: 0, speed: 0, size: 0, ripple: false };
  });
  let next = 0;
  function burst(x: number, y: number, count: number, ripple = false) {
    for (let i = 0; i < count; i++) {
      const b = bubbles[next++ % bubbles.length];
      b.age = 0;
      b.ripple = ripple;
      b.size = 1.5 + Math.random() * 2.4;
      b.speed = 24 + Math.random() * 42;
      b.mesh.position.set(x + (Math.random() - 0.5) * (count - 1) * 3, y, 150);
      b.mesh.visible = true;
    }
  }

  let width = 0,
    height = 0,
    time = 0,
    previous = 0,
    frames = 0,
    sampled = 0;
  let small = false,
    economy = false,
    paused = false,
    section = "";
  let huntUntil = 0,
    biteUntil = 0,
    cooldown = 0,
    trail = 0;
  let prey: (typeof fish)[number] | undefined;
  let turn = 0,
    pursuitX = 0,
    pursuitY = 0,
    trackingX = 0,
    trackingY = 0;
  const pointer = new THREE.Vector2(Infinity, Infinity);
  const tap = new THREE.Vector2();
  const target = new THREE.Vector2();
  const mouth = new THREE.Vector3();
  let textRects: DOMRect[] | undefined;
  const stopped = () =>
    paused || motion.matches || document.hidden || section === "home";
  const reef = () => section === "about" && !small;

  function openWater(event: PointerEvent) {
    if (
      stopped() ||
      !event.isPrimary ||
      !(event.target instanceof Element) ||
      event.target.closest(control + ",p,h1,h2,h3,li,label")
    )
      return false;
    // Text can be transparent to hit testing in the overlay above the canvas.
    textRects ??= Array.from(
      document.querySelectorAll(
        "main :is(p,h1,h2,h3,h4,li,figcaption,output,span),footer p"
      )
    )
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.bottom > 0 && r.top < height);
    return !textRects.some(
      (r) =>
        event.clientX >= r.left &&
        event.clientX <= r.right &&
        event.clientY >= r.top &&
        event.clientY <= r.bottom
    );
  }

  function leave() {
    pointer.set(Infinity, Infinity);
  }
  function scroll() {
    leave();
    textRects = undefined;
  }
  function move(event: PointerEvent) {
    if (
      event.pointerType !== "mouse" ||
      !fine.matches ||
      event.buttons ||
      !openWater(event)
    )
      return leave();
    pointer.set(event.clientX, height - event.clientY);
    if (time >= trail) {
      burst(pointer.x, pointer.y, 1);
      trail = time + 0.095;
    }
  }

  function nearest() {
    let best: typeof prey;
    let distance = Infinity;
    for (let i = 0; i < school.count; i++) {
      const f = fish[i];
      const d = Math.hypot(f.x - shark.position.x, f.y - shark.position.y);
      if (d < distance && f.x > 0 && f.x < width) {
        best = f;
        distance = d;
      }
    }
    return best;
  }

  function down(event: PointerEvent) {
    tap.set(Infinity, Infinity);
    if (event.button === 0 && openWater(event))
      tap.set(event.clientX, height - event.clientY);
  }

  function up(event: PointerEvent) {
    const x = event.clientX,
      y = height - event.clientY;
    if (Math.hypot(x - tap.x, y - tap.y) > 9 || !openWater(event)) return;
    burst(x, y, 1, true);
    let dart = false;
    for (let i = 0; i < school.count; i++) {
      const f = fish[i];
      if (Math.hypot(f.x - x, f.y - y) < 58) {
        f.vx = (f.x >= x ? 1 : -1) * 225;
        f.vy = (f.y >= y ? 1 : -1) * 95;
        f.fleeUntil = time + 0.7;
        dart = true;
      }
    }
    if (dart) burst(x, y, 7);
    if (time < cooldown) return;
    if (
      shark.visible &&
      Math.hypot(x - shark.position.x, (y - shark.position.y) * 1.7) <
        shark.scale.x * 53 + 18
    ) {
      prey = nearest();
      if (prey) {
        huntUntil = time + 1.8;
        cooldown = time + 5;
      }
    } else if (
      angler.visible &&
      Math.hypot(x - angler.position.x, y - angler.position.y) <
        angler.scale.x * 66 + 26
    ) {
      biteUntil = time + 0.68;
      cooldown = time + 1.25;
      target.set(x, y);
    }
  }

  function swimSharks(dt: number) {
    const t = time * (reef() ? 0.24 : 0.16);
    const length = Math.min(
      width * (small ? 0.39 : reef() ? 0.26 : 0.235),
      height * (reef() ? 0.49 : 0.36),
      410
    );
    const baseX =
      width * (reef() ? 0.765 + 0.082 * sin(t) : 0.54 + 0.245 * sin(t));
    const baseY =
      height *
      (reef() ? 0.45 + 0.054 * sin(t * 1.7) : 0.119 + 0.018 * sin(t * 1.7));
    if (time >= huntUntil) prey = undefined;
    const curious =
      Math.hypot(pointer.x - baseX, pointer.y - baseY) < length * 0.7;
    const seek = prey ?? (curious ? nearest() : undefined);
    const limit = length * (prey ? 0.8 : 0.17);
    const dx = seek ? seek.x - baseX : 0;
    const dy = seek ? seek.y - baseY : 0;
    pursuitX = damp(pursuitX, clamp(dx, -limit, limit), prey ? 3 : 1.65, dt);
    pursuitY = damp(pursuitY, clamp(dy, -limit, limit), 2, dt);
    const x = clamp(
      baseX + pursuitX,
      width * (reef() ? 0.665 : 0.24),
      width * 0.86
    );
    const y = clamp(
      baseY + pursuitY,
      height * (reef() ? 0.24 : 0.092),
      height * (reef() ? 0.66 : 0.162)
    );
    const yaw = seek
      ? dx > 0
        ? -0.35
        : -PI + 0.35
      : Math.atan2(-0.28, cos(t));
    turn = damp(turn, yaw, prey ? 4 : 2.8, dt);
    shark.position.set(x, y, 0);
    shark.scale.setScalar(length / 100);
    shark.rotation.set(
      0.19,
      turn,
      seek ? clamp(dy / length, -0.22, 0.22) : 0.064 * cos(t * 1.7),
      "YXZ"
    );
    shark.material.uniforms.phase.value += dt * (prey ? 8 : 3.3);
    distant.position.set(
      width * (0.8 + 0.106 * sin(2 + t)),
      height * (0.695 + 0.033 * sin(t + 2)),
      -140
    );
    distant.scale.setScalar(length / 198);
    distant.rotation.set(0.15, Math.atan2(-0.29, cos(2 + t)), 0.06, "YXZ");
    distant.material.uniforms.phase.value = time * 4;
  }

  function swimSchool(dt: number) {
    const spacing = Math.min(width / 36, height / 19, 43);
    for (let i = 0; i < school.count; i++) {
      const f = fish[i];
      const group = i % 2;
      const t = time * 0.32 + group * PI + 0.62 + sin(f.seed) * 0.1;
      const baseX =
        width * (reef() ? 0.77 + 0.112 * sin(t) : 0.55 + 0.28 * sin(t));
      const baseY =
        height * (reef() ? 0.29 + group * 0.28 : 0.095 + group * 0.086);
      const x = baseX + spacing * (Math.floor(i / 2) - school.count / 4) * 0.88;
      const y =
        baseY + spacing * (0.64 * sin(f.seed) + 0.36 * sin(time + i * 0.6));
      const predator =
        shark.visible &&
        Math.hypot(x - shark.position.x, y - shark.position.y) <
          shark.scale.x * 58;
      const near = Math.hypot(x - pointer.x, y - pointer.y) < 87;
      const threat = near ? pointer : shark.position;
      const flee = predator || near;
      const force = near ? 86 : spacing * 1.55;
      const speed = time < f.fleeUntil ? 2.6 : flee ? 5 : 1.5;
      f.dx =
        damp(f.dx, flee ? Math.sign(x - threat.x) * force : 0, speed, dt) +
        f.vx * dt;
      f.dy =
        damp(
          f.dy,
          flee ? Math.sign(y - threat.y) * force * 0.58 : 0,
          speed,
          dt
        ) +
        f.vy * dt;
      f.vx *= Math.exp(-4 * dt);
      f.vy *= Math.exp(-4 * dt);
      const nextX = clamp(
        x + f.dx,
        width * (reef() ? 0.55 : 0.1),
        width * 0.985
      );
      const nextY = clamp(y + f.dy, 12, height * (reef() ? 0.74 : 0.235));
      const yaw = Math.atan2(
        -0.22,
        cos(t) + (nextX - f.x) / Math.max(dt * 55, 1)
      );
      f.yaw = dt
        ? damp(f.yaw, yaw, flee ? 10 : 5, dt)
        : Math.atan2(-0.22, cos(t));
      f.x = nextX;
      f.y = nextY;
      transform.position.set(f.x, f.y, 60 + i);
      transform.rotation.set(0, f.yaw, 0.13 * sin(time + f.seed), "YXZ");
      transform.scale.setScalar(
        (0.23 + 0.05 * cos(f.seed)) * clamp(spacing / 32, 0.61, 1.27)
      );
      transform.updateMatrix();
      school.setMatrixAt(i, transform.matrix);
      if (dt === 0) {
        if (section === "about") color.setHex(i % 3 ? 0xfff5b4 : 0xf5a086);
        else color.setRGB(0.12, 1.42, 4.2);
        school.setColorAt(i, color);
      }
    }
    school.instanceMatrix.needsUpdate = true;
    if (!dt && school.instanceColor) school.instanceColor.needsUpdate = true;
    school.material.uniforms.phase.value = time * 8;
  }

  function drift(dt: number) {
    const size = Math.min(width * (small ? 0.36 : 0.205), height * 0.337, 275);
    const x = width * (small ? 0.6 : 0.52) + size * 0.24 * sin(time * 0.38);
    const y = height * (small ? 0.245 : 0.21) + size * 0.035 * sin(time * 1.2);
    const bite = Math.max(0, (biteUntil - time) / 0.68);
    const focus = bite ? target : pointer;
    const close = Math.hypot(x - focus.x, y - focus.y) < size * 1.15;
    const reach = size * (bite ? 0.32 : 0.17);
    trackingX = damp(
      trackingX,
      close ? clamp(focus.x - x, -reach, reach) : 0,
      bite ? 7 : 2,
      dt
    );
    trackingY = damp(
      trackingY,
      close ? clamp(focus.y - y, -size * 0.06, size * 0.06) : 0,
      3,
      dt
    );
    turn = damp(
      turn,
      close && focus.x < x - 8 ? -2.86 : -0.25,
      bite ? 7 : 2.2,
      dt
    );
    angler.scale.setScalar(size / 100);
    angler.position.set(x + trackingX, y + trackingY, 0);
    angler.rotation.set(
      -0.07,
      turn,
      (trackingY / size) * 2.8 + 0.035 * sin(time),
      "YXZ"
    );
    angler.material.uniforms.phase.value = time * 3.4;
    jaw.rotation.z =
      -0.05 + 0.038 * sin(time * 2) - 0.52 * sin(PI * bite * bite);
    glow.scale.setScalar(47 + 4 * sin(time * 2.7) + (close ? 14 : 0));
    if (bite > 0 && bite <= 0.27 && bite + dt / 0.68 > 0.27) {
      angler.localToWorld(mouth.set(43, 2, 0));
      burst(mouth.x, mouth.y, 12);
    }
  }

  function draw(dt: number) {
    time += dt;
    if (shark.visible) swimSharks(dt);
    if (school.visible) swimSchool(dt);
    if (angler.visible) drift(dt);
    for (const b of bubbles) {
      if (!b.mesh.visible) continue;
      b.age += dt * (b.ripple ? 1.45 : 1);
      b.mesh.visible = b.age < 1;
      if (!b.ripple) {
        b.mesh.position.y += b.speed * dt;
        b.mesh.position.x += sin(b.age * 6 + b.speed) * dt * 10;
      }
      b.mesh.scale.setScalar(b.ripple ? 4 + b.age * 42 : b.size);
      b.mesh.material.opacity = (1 - b.age) * (b.ripple ? 0.23 : 0.45);
    }
    renderer.render(scene, camera);
  }

  function frame(now: number) {
    if (!previous) previous = now;
    const elapsed = now - previous;
    if (elapsed < (small || economy ? 32 : 16)) return;
    previous = now;
    if (!economy && ++frames >= 60) {
      if (now - sampled > 2600) {
        economy = true;
        resize();
      }
      frames = 0;
      sampled = now;
    }
    draw(Math.min(0.05, elapsed / 1000));
  }

  function resize() {
    scroll();
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    small = width < 800;
    const ratio = Math.min(
      window.devicePixelRatio,
      economy ? 0.8 : small ? 1.25 : 1.5
    );
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    if (camera.right !== width || camera.top !== height)
      renderer.setSize(width, height, false);
    camera.right = width;
    camera.top = height;
    camera.updateProjectionMatrix();
    distant.visible = reef();
    distant.material.uniforms.light.value = 0.39;
    shark.visible = ["about", "experience", "projects"].includes(section);
    shark.material.uniforms.light.value =
      section === "projects" ? 0.095 : section === "experience" ? 0.63 : 1;
    angler.visible = section === "footer";
    school.visible = !angler.visible;
    school.count = school.visible ? (small || economy ? 8 : 16) : 0;
    school.material.uniforms.light.value =
      section === "about" ? 1 : section === "tools" ? 0.88 : 0.26;
    if (section !== "home" && !document.hidden) draw(0);
  }

  function refresh() {
    renderer.setAnimationLoop(null);
    previous = frames = 0;
    sampled = performance.now();
    bubbles.forEach((b) => (b.mesh.visible = false));
    resize();
    if (!stopped()) renderer.setAnimationLoop(frame);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("scroll", scroll, { passive: true });
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerdown", down, { passive: true });
  window.addEventListener("pointerup", up, { passive: true });
  window.addEventListener("blur", leave);
  document.addEventListener("pointerleave", leave);
  document.addEventListener("visibilitychange", refresh);
  motion.addEventListener("change", refresh);

  return {
    update(zone: string, freeze: boolean) {
      if (zone !== section) {
        section = zone;
        prey = undefined;
        turn = -0.27;
        time = huntUntil = biteUntil = cooldown = trail = 0;
        pursuitX = pursuitY = trackingX = trackingY = 0;
        fish.forEach((f) => (f.dx = f.dy = f.vx = f.vy = f.fleeUntil = 0));
      }
      paused = freeze;
      refresh();
    },
    dispose() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("blur", leave);
      document.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", refresh);
      motion.removeEventListener("change", refresh);
      glow.material.map?.dispose();
      glow.material.dispose();
      school.dispose();
      scene.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          node.geometry.dispose();
          node.material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
