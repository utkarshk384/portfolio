import * as THREE from "three";

import {
  anglerfish,
  reefFish,
  reefShark,
  swimMaterial,
} from "./wildlifeModels";
import { overscan } from "./viewport";

const { clamp, damp } = THREE.MathUtils;
const { sin, cos, PI } = Math;
// Match --hover in dive.module.css.
const hoverSeconds = 0.7;
function hoverProgress(value: number, active: boolean, dt: number) {
  return clamp(value + (active ? dt : -dt) / hoverSeconds, 0, 1);
}
function ease(value: number) {
  return THREE.MathUtils.smoothstep(value, 0, 1);
}
// A moving target may only cross the pointer for one frame. Complete the
// opening motion, hold while hovered, then ease back over the remaining time.
function reaction() {
  let value = 0;
  let rising = false;
  return (over: boolean, dt: number) => {
    if (over) rising = true;
    if (rising) {
      value = Math.min(1, value + dt / (hoverSeconds * 0.25));
      if (value === 1) rising = false;
    } else {
      value = Math.max(0, value - dt / (hoverSeconds * 0.75));
    }
    return ease(value);
  };
}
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
      depthTest: true,
    })
  );
}

function createAngler() {
  const model = anglerfish();
  const body = new THREE.Mesh(model.head, swimMaterial("angler"));
  const jaw = new THREE.Mesh(model.jaw, body.material);
  jaw.position.set(20, -4, 0);
  const glow = glowSprite();
  glow.position.set(55, 24, 0);
  body.add(jaw, glow);
  return Object.assign(body, { jaw, glow });
}

function createGeometry() {
  return {
    reef: reefShark(),
    fish: reefFish(),
    ring: new THREE.RingGeometry(0.88, 1, 24),
  };
}

export function createWildlife(parent: THREE.Scene, invalidate: () => void) {
  const sections = Array.from(
    document.querySelectorAll<HTMLElement>("main section[data-art]")
  );
  const geometry = createGeometry();
  const habitats = sections.map((element, i) =>
    createHabitat(parent, element, i / Math.max(1, sections.length - 1), geometry)
  );

  function scroll() {
    habitats.forEach((habitat) => habitat.scroll());
    invalidate();
  }
  const leave = () => habitats.forEach((habitat) => habitat.leave());
  const move = (event: PointerEvent) =>
    habitats.forEach((habitat) => habitat.move(event));
  const down = (event: PointerEvent) =>
    habitats.forEach((habitat) => habitat.down(event));
  const up = (event: PointerEvent) =>
    habitats.forEach((habitat) => habitat.up(event));

  window.addEventListener("scroll", scroll, { passive: true });
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerdown", down, { passive: true });
  window.addEventListener("pointerup", up, { passive: true });
  window.addEventListener("blur", leave);
  document.addEventListener("pointerleave", leave);
  return {
    draw(width: number, height: number, dt: number, elapsed: number) {
      habitats.forEach((habitat) => habitat.draw(width, height, dt, elapsed));
    },
    dispose() {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("blur", leave);
      document.removeEventListener("pointerleave", leave);
      habitats.forEach((habitat) => habitat.dispose());
      geometry.reef.head.dispose();
      geometry.reef.jaw.dispose();
      geometry.fish.dispose();
      geometry.ring.dispose();
    },
  };
}

function createHabitat(
  parent: THREE.Scene,
  element: HTMLElement,
  depth: number,
  { reef, fish: fishGeometry, ring }: ReturnType<typeof createGeometry>
) {
  const scene = new THREE.Group();
  scene.name = element.id;
  parent.add(scene);
  const shallow = element.id === "about" ? 1 : 0;
  let hoverDelta = 0;
  function makeShark() {
    const body = new THREE.Mesh(reef.head, swimMaterial("shark"));
    const lower = new THREE.Mesh(reef.jaw, body.material);
    lower.position.copy(reef.hinge);
    body.add(lower);
    return Object.assign(body, { lower, opening: reaction() });
  }
  const sharks = Array.from(
    { length: THREE.MathUtils.randInt(1, 3) },
    makeShark
  );
  const schools = THREE.MathUtils.randInt(1, 3);
  sharks.forEach((body, i) => {
    body.material.uniforms.light.value =
      (0.54 + 0.46 * shallow) * (1 - i * 0.18);
  });
  const angler = element.id === "footer" ? createAngler() : null;
  if (angler) scene.add(angler);

  const fish = Array.from({ length: schools * 8 }, (_, i) => ({
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    vx: 0,
    vy: 0,
    seed: i * 2.39996,
    yaw: 0,
    fleeUntil: 0,
    dodge: reaction(),
    dodging: false,
    side: 1,
  }));
  const school = new THREE.InstancedMesh(
    fishGeometry,
    swimMaterial("school"),
    fish.length
  );
  school.material.uniforms.light.value = 1 - 0.76 * depth;
  school.frustumCulled = false;
  school.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  let population = 0;
  const colors = [0xffefae, 0xff9274].map((hex) => {
    const color = new THREE.Color(hex);
    color.g *= 1 + (1 - shallow) * 0.7;
    color.b += (1 - shallow) * 2;
    return color;
  });
  const slots = new Int8Array(fish.length).fill(-1);
  const transform = new THREE.Object3D();
  scene.add(...sharks, school);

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
    viewportHeight = 0,
    time = depth * 17;
  let small = false,
    paused = false;
  const blend = (deep: number, surface: number) =>
    shallow && !small ? surface : deep;
  let huntUntil = 0,
    biteUntil = 0,
    biteDuration = hoverSeconds,
    glowProgress = 0,
    cooldown = 0,
    trail = 0;
  let prey: (typeof fish)[number] | undefined;
  let hunter = sharks[0];
  let sharkPhase = depth * 9,
    anglerTurn = -0.25,
    tapBiteUntil = 0,
    pursuitX = 0,
    pursuitY = 0,
    trackingX = 0,
    trackingY = 0;
  const pointer = new THREE.Vector2(Infinity, Infinity);
  const tap = new THREE.Vector2();
  const target = new THREE.Vector2();
  const mouth = new THREE.Vector3();
  let textRects: DOMRect[] | undefined;
  const stopped = () => paused || document.hidden;

  function localY(event: PointerEvent) {
    return viewportHeight - event.clientY - scene.position.y;
  }

  function openWater(event: PointerEvent) {
    if (
      !scene.visible ||
      localY(event) < 0 ||
      localY(event) >= height ||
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
      .filter((r) => r.bottom > 0 && r.top < viewportHeight);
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
      event.pointerType === "touch" ||
      event.buttons ||
      !openWater(event)
    )
      return leave();
    pointer.set(event.clientX, localY(event));
    if (
      angler &&
      time >= cooldown &&
      pointer.distanceTo(target.set(angler.position.x, angler.position.y)) <
        angler.scale.x * 67
    ) {
      biteDuration = hoverSeconds;
      biteUntil = time + biteDuration;
      cooldown = time + 2.5;
      target.copy(pointer);
    }
    if (time >= trail) {
      burst(pointer.x, pointer.y, 1);
      trail = time + 0.095;
    }
  }

  function nearest() {
    let best: typeof prey;
    let distance = Infinity;
    for (let i = 0; i < population; i++) {
      const f = fish[i];
      const d = Math.hypot(f.x - hunter.position.x, f.y - hunter.position.y);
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
      tap.set(event.clientX, localY(event));
  }

  function up(event: PointerEvent) {
    const x = event.clientX,
      y = localY(event);
    if (Math.hypot(x - tap.x, y - tap.y) > 9 || !openWater(event)) return;
    burst(x, y, 1, true);
    let dart = false;
    for (let i = 0; i < population; i++) {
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
    const clicked = sharks.find(
      (body) =>
        body.visible &&
        Math.hypot(x - body.position.x, (y - body.position.y) * 2) <
          body.scale.x * 52 + 10
    );
    if (clicked) {
      hunter = clicked;
      prey = nearest();
      if (prey) {
        huntUntil = time + 1.8;
        cooldown = time + 5;
      }
    } else if (
      angler &&
      Math.hypot(x - angler.position.x, y - angler.position.y) <
        angler.scale.x * 66 + 26
    ) {
      biteDuration = 0.68;
      biteUntil = time + biteDuration;
      tapBiteUntil = biteUntil;
      cooldown = time + 1.25;
      target.set(x, y);
    }
  }

  function animateJaw(body: typeof hunter) {
    const dx = pointer.x - body.position.x;
    const dy = pointer.y - body.position.y;
    const span = Math.max(0.35, Math.abs(cos(body.rotation.y)));
    const hover =
      body.visible && Math.hypot(dx / span, dy * 3) < body.scale.x * 52;
    body.lower.rotation.z = -0.61 * body.opening(hover, hoverDelta);
  }

  function swimSharks(dt: number) {
    sharkPhase += dt * blend(0.16, 0.24);
    const length = Math.min(
      width * (small ? 0.39 : blend(0.235, 0.26)),
      viewportHeight * blend(0.36, 0.49),
      410
    );
    if (time >= huntUntil || !hunter.visible) prey = undefined;
    const limit = length * 0.8;
    for (let i = 0; i < sharks.length; i++) {
      const body = sharks[i];
      if (!body.visible) continue;
      const t = sharkPhase * (1 + i * 0.12) + i * 2.2;
      const baseX = width * blend(0.54 + 0.34 * sin(t), 0.765 + 0.14 * sin(t));
      const lane = [0.12, 0.84, 0.41][i];
      const baseY =
        height *
        blend(
          lane + 0.035 * sin(t * 1.7),
          0.45 + (i === 1 ? 0.24 : i === 2 ? -0.23 : 0) + 0.054 * sin(t * 1.7)
        );
      const hunting = body === hunter && prey;
      const dx = hunting ? hunting.x - baseX : 0;
      const dy = hunting ? hunting.y - baseY : 0;
      if (body === hunter) {
        pursuitX = damp(
          pursuitX,
          clamp(dx, -limit, limit),
          hunting ? 3 : 1.65,
          dt
        );
        pursuitY = damp(pursuitY, clamp(dy, -limit, limit), 2, dt);
      }
      body.position.set(
        clamp(
          baseX + (body === hunter ? pursuitX : 0),
          width * 0.15,
          width * 0.88
        ),
        clamp(
          baseY + (body === hunter ? pursuitY : 0),
          height * 0.07,
          height * 0.93
        ),
        -i * 95
      );
      const yaw = hunting
        ? dx > 0
          ? -0.35
          : -PI + 0.35
        : Math.atan2(-0.28, cos(t));
      const turn = dt ? damp(body.rotation.y, yaw, hunting ? 4 : 2.8, dt) : yaw;
      body.rotation.set(
        0.19,
        turn,
        hunting ? clamp(dy / length, -0.22, 0.22) : 0.064 * cos(t * 1.7),
        "YXZ"
      );
      body.scale.setScalar((length * [1, 0.57, 0.72][i]) / 100);
      body.material.uniforms.phase.value += dt * (hunting ? 8 : 3.3 + i);
      animateJaw(body);
    }
  }

  function swimSchool(dt: number, members: number) {
    const spacing = Math.min(width / 36, height / 19, 43);
    let visible = 0;
    for (let i = 0; i < population; i++) {
      const f = fish[i];
      const group = Math.floor(i / members);
      const t = time * 0.32 + group * 2.45 + 0.62 + sin(f.seed) * 0.1;
      const baseX = width * blend(0.53 + 0.31 * sin(t), 0.76 + 0.13 * sin(t));
      const baseY =
        height * blend([0.15, 0.73, 0.36][group], 0.29 + group * 0.25);
      const x = baseX + spacing * ((i % members) - (members - 1) / 2) * 0.88;
      const y =
        baseY + spacing * (0.64 * sin(f.seed) + 0.36 * sin(time + i * 0.6));
      const predator = sharks.find(
        (body) =>
          body.visible &&
          Math.hypot(x - body.position.x, y - body.position.y) <
            body.scale.x * 58
      );
      const near = Math.hypot(f.x - pointer.x, f.y - pointer.y) < 87;
      if (near && !f.dodging) f.side = f.y >= pointer.y ? 1 : -1;
      const dodge = f.dodge(near, hoverDelta) * 86;
      f.dodging = dodge > 0;
      const threat = predator?.position;
      const flee = !!threat;
      const force = spacing * 1.55;
      const speed = time < f.fleeUntil ? 2.6 : flee ? 5 : 1.5;
      const dodgeX = threat ? Math.sign(x - threat.x) * force : 0;
      f.dx = damp(f.dx, dodgeX, speed, dt) + f.vx * dt;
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
        x + f.dx + cos(t) * dodge * 0.55,
        width * blend(0.1, 0.55),
        width * 1.06
      );
      const nextY = clamp(y + f.dy + f.side * dodge * 0.58, 12, height * 0.94);
      // A dodge offsets the swimming path without steering the fish.
      const yaw = Math.atan2(-0.22, cos(t));
      f.yaw = dt ? damp(f.yaw, yaw, 5, dt) : yaw;
      f.x = nextX;
      f.y = nextY;
      // Keep simulating offscreen fish for hunts, but skip their matrix work.
      // A 32px margin covers the largest fish through every swim pose.
      const screenY = scene.position.y + f.y;
      const margin = 32 + overscan;
      if (screenY < -margin || screenY > viewportHeight + margin) continue;
      // Pack the visible instances together without changing their colors.
      const tint = i % 3 ? 0 : 1;
      if (slots[visible] !== tint) {
        slots[visible] = tint;
        school.setColorAt(visible, colors[tint]);
        if (school.instanceColor) school.instanceColor.needsUpdate = true;
      }
      transform.position.set(f.x, f.y, i % 3 === 0 ? 370 + i : 60 + i);
      transform.rotation.set(0, f.yaw, 0.13 * sin(time + f.seed), "YXZ");
      transform.scale.setScalar(
        (0.34 + 0.07 * cos(f.seed)) * clamp(spacing / 32, 0.61, 1.27)
      );
      transform.updateMatrix();
      school.setMatrixAt(visible++, transform.matrix);
    }
    school.count = visible;
    school.visible = visible > 0;
    if (visible) school.instanceMatrix.needsUpdate = true;
    school.material.uniforms.phase.value = time * 8;
  }

  function drift(dt: number) {
    if (!angler) return;
    const { jaw, glow } = angler;
    const size = Math.min(width * (small ? 0.36 : 0.205), height * 0.337, 275);
    const x = width * (small ? 0.6 : 0.52) + size * 0.24 * sin(time * 0.38);
    const y = height * (small ? 0.245 : 0.21) + size * 0.035 * sin(time * 1.2);
    const bite = Math.max(0, (biteUntil - time) / biteDuration);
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
    anglerTurn = damp(
      anglerTurn,
      time < tapBiteUntil && focus.x < x - 8 ? -2.86 : -0.25,
      bite ? 7 : 2.2,
      dt
    );
    angler.scale.setScalar(size / 100);
    angler.position.set(x + trackingX, y + trackingY, 0);
    angler.rotation.set(
      -0.07,
      anglerTurn,
      (trackingY / size) * 2.8 + 0.035 * sin(time),
      "YXZ"
    );
    angler.material.uniforms.phase.value = time * 3.4;
    jaw.rotation.z =
      -0.05 + 0.038 * sin(time * 2) - 0.52 * sin(PI * ease(bite));
    glowProgress = hoverProgress(glowProgress, close, dt);
    glow.scale.setScalar(47 + 4 * sin(time * 2.7) + ease(glowProgress) * 14);
    if (bite > 0 && bite <= 0.27 && bite + dt / biteDuration > 0.27) {
      angler.localToWorld(mouth.set(43, 2, 0));
      burst(mouth.x, mouth.y - scene.position.y, 12);
    }
  }

  function draw(w: number, h: number, dt: number, elapsed: number) {
    hoverDelta = elapsed;
    // The canvas is fixed. Only the group's origin follows the section.
    // Scroll distance never drives a swim phase, heading, size or population.
    const rect = element.getBoundingClientRect();
    scene.position.y = h - rect.bottom;
    const margin = 80 + overscan;
    scene.visible = rect.bottom > -margin && rect.top < h + margin;
    if (!scene.visible) return;
    if (width !== w || height !== rect.height || viewportHeight !== h) scroll();
    width = w;
    height = rect.height;
    viewportHeight = h;
    small = width < 800;
    if (!dt && !paused) {
      leave();
      tap.set(Infinity, Infinity);
      for (const b of bubbles) b.mesh.visible = false;
    }
    paused = !dt;
    const members = small ? 5 : 8;
    population = schools * members;
    if (prey && fish.indexOf(prey) >= population) prey = undefined;
    time += dt;
    swimSharks(dt);
    swimSchool(dt, members);
    drift(dt);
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
  }

  return {
    draw,
    scroll,
    leave,
    move,
    down,
    up,
    dispose() {
      parent.remove(scene);
      if (angler) {
        angler.glow.material.map?.dispose();
        angler.glow.material.dispose();
        angler.geometry.dispose();
        angler.jaw.geometry.dispose();
        angler.material.dispose();
      }
      school.dispose();
      school.material.dispose();
      sharks.forEach((body) => body.material.dispose());
      bubbles.forEach(({ mesh }) => mesh.material.dispose());
    },
  };
}
