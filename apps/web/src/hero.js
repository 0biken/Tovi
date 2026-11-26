import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// The hero: a phone and a laptop. A faint dashed path loops up through a grey cloud
// ("the long way round"); a bright stream of ◇ packets goes straight across ("the direct one").
// Decorative only: the stage around the canvas carries the accessible description.

const BLUE = new THREE.Color('#3B82F6');
const SLATE_BODY = new THREE.Color('#334155');
const SLATE_GHOST = new THREE.Color('#94A3B8');

const SEND_SECONDS = 4.2; // one file, phone to laptop
const PACKETS = 16;
const GHOSTS = 3;

export function mountHero(stage) {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return; // No WebGL: the static illustration stays.
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  stage.appendChild(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const LOOK = new THREE.Vector3(0, 1.05, 0);

  const key = new THREE.DirectionalLight('#ffffff', 1.4);
  key.position.set(3, 6, 6);
  const rim = new THREE.DirectionalLight('#93C5FD', 1.2);
  rim.position.set(-4, 3, -6);
  scene.add(key, rim, new THREE.AmbientLight('#ffffff', 0.3));

  const root = new THREE.Group();
  scene.add(root);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: SLATE_BODY, metalness: 0.6, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.18,
  });

  // ---- Phone (sender) ----
  const phoneScreen = makeScreen(256, 512, drawPhone);
  const phone = new THREE.Group();
  phone.add(new THREE.Mesh(new RoundedBoxGeometry(1.0, 2.0, 0.1, 5, 0.13), bodyMat));
  const phoneGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.86), phoneScreen.material);
  phoneGlass.position.z = 0.0505;
  phone.add(phoneGlass);
  phone.position.set(-2.9, 0.55, 0.4);
  phone.rotation.set(-0.05, 0.42, 0.05);
  root.add(phone);

  // ---- Laptop (receiver) ----
  const laptopScreen = makeScreen(512, 320, drawLaptop);
  const laptop = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.09, 2.0, 4, 0.04), bodyMat);
  base.position.y = -0.045;
  const hinge = new THREE.Group();
  hinge.position.set(0, 0, -1.0);
  hinge.rotation.x = -0.22;
  const lid = new THREE.Mesh(new RoundedBoxGeometry(3.0, 1.9, 0.06, 4, 0.04), bodyMat);
  lid.position.y = 0.95;
  const lidGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.75), laptopScreen.material);
  lidGlass.position.set(0, 0.95, 0.031);
  hinge.add(lid, lidGlass);
  laptop.add(base, hinge);
  laptop.position.set(2.35, -0.35, -0.3);
  laptop.rotation.y = -0.38;
  root.add(laptop);

  root.updateMatrixWorld(true);
  const from = phoneGlass.localToWorld(new THREE.Vector3(0.18, 0.1, 0.02));
  const to = lidGlass.localToWorld(new THREE.Vector3(-0.6, -0.1, 0.02));

  // ---- The direct path ----
  const direct = new THREE.QuadraticBezierCurve3(
    from,
    new THREE.Vector3((from.x + to.x) / 2, Math.max(from.y, to.y) + 0.35, 0.6),
    to,
  );
  const beam = new THREE.Mesh(
    new THREE.TubeGeometry(direct, 80, 0.012, 8, false),
    new THREE.MeshBasicMaterial({
      color: BLUE, transparent: true, opacity: 0.6, depthWrite: false, // normal blending: additive vanishes on the light page
    }),
  );
  root.add(beam);

  const packetMat = new THREE.MeshStandardMaterial({
    color: BLUE, emissive: BLUE, emissiveIntensity: 0.7, metalness: 0.1, roughness: 0.35,
  });
  const packets = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.1), packetMat, PACKETS);
  root.add(packets);

  // ---- The long way round, through a cloud ----
  const cloudAt = new THREE.Vector3(-0.1, 3.05, -2.6);
  const ghostPath = new THREE.CatmullRomCurve3([
    from,
    new THREE.Vector3(-2.2, 2.4, -1.4),
    cloudAt,
    new THREE.Vector3(1.9, 2.3, -1.6),
    to,
  ]);
  const ghostLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(ghostPath.getPoints(120)),
    new THREE.LineDashedMaterial({
      color: SLATE_GHOST, dashSize: 0.09, gapSize: 0.09, transparent: true, opacity: 0.45,
    }),
  );
  ghostLine.computeLineDistances();
  root.add(ghostLine);

  const cloud = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({
    color: SLATE_GHOST, wireframe: true, transparent: true, opacity: 0.16,
  });
  for (const [x, y, r] of [[-0.55, -0.05, 0.42], [0.05, 0.18, 0.56], [0.6, -0.02, 0.4], [0.05, -0.18, 0.36]]) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat);
    puff.position.set(x, y, 0);
    cloud.add(puff);
  }
  cloud.position.copy(cloudAt);
  root.add(cloud);

  const ghostMat = new THREE.MeshBasicMaterial({ color: SLATE_GHOST, transparent: true, opacity: 0.5 });
  const ghosts = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.05), ghostMat, GHOSTS);
  root.add(ghosts);

  // ---- Layout ----
  function resize() {
    const { width, height } = stage.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Keep ~8.8 units of width and ~5.6 of height in view, whichever needs more distance.
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(8.1 / (2 * t * camera.aspect), 5.0 / (2 * t));
    camera.position.set(0, 1.3, dist);
    camera.lookAt(LOOK);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(() => {
    resize();
    if (!running) draw(still);
  }).observe(stage);

  // ---- Pointer parallax (fine pointers only) ----
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  if (matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      tilt.ty = (e.clientX / window.innerWidth - 0.5) * 0.22;
      tilt.tx = (e.clientY / window.innerHeight - 0.5) * 0.08;
    }, { passive: true });
  }

  // ---- Frame ----
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const spin = new THREE.Euler();
  const still = SEND_SECONDS * 0.62; // the frame shown with reduced motion
  let lastProgress = -1;
  let delivered = 0;

  function draw(time) {
    const cycle = time / SEND_SECONDS;
    const progress = cycle % 1;
    const finished = Math.floor(cycle);

    for (let i = 0; i < PACKETS; i++) {
      const t = (progress * 2.4 + i / PACKETS) % 1;
      direct.getPointAt(t, p);
      const size = Math.sin(Math.PI * t) ** 0.6;
      q.setFromEuler(spin.set(time * 1.6 + i, time * 2.1 + i * 0.5, 0));
      s.setScalar(0.35 + 0.65 * size);
      packets.setMatrixAt(i, m.compose(p, q, s));
    }
    packets.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < GHOSTS; i++) {
      const t = (time * 0.035 + i / GHOSTS) % 1; // crawls: the long way is slow
      ghostPath.getPointAt(t, p);
      s.setScalar(Math.sin(Math.PI * t) ** 0.5);
      ghosts.setMatrixAt(i, m.compose(p, q.identity(), s));
    }
    ghosts.instanceMatrix.needsUpdate = true;

    cloud.position.y = cloudAt.y + Math.sin(time * 0.6) * 0.06;
    cloud.rotation.y = time * 0.08;
    packetMat.emissiveIntensity = 0.65 + Math.sin(time * 3) * 0.15;

    // Screens: redraw only when the visible state changes (~30 steps per send).
    const step = Math.floor(progress * 30);
    if (step !== lastProgress) {
      lastProgress = step;
      phoneScreen.draw(progress);
    }
    if (finished !== delivered) {
      delivered = finished;
      laptopScreen.draw(Math.min(finished, 3));
    }

    tilt.x += (tilt.tx - tilt.x) * 0.05;
    tilt.y += (tilt.ty - tilt.y) * 0.05;
    root.rotation.set(tilt.x, tilt.y, 0);

    renderer.render(scene, camera);
  }

  // ---- Run only while visible and motion is welcome ----
  const clock = new THREE.Clock(false);
  let elapsed = 0;
  let running = false;
  let onScreen = true;

  function update() {
    const shouldRun = onScreen && !document.hidden && !reduceMotion.matches;
    if (shouldRun && !running) {
      running = true;
      clock.start();
      renderer.setAnimationLoop(() => {
        elapsed += Math.min(clock.getDelta(), 0.1);
        draw(elapsed);
      });
    } else if (!shouldRun && running) {
      running = false;
      clock.stop();
      renderer.setAnimationLoop(null);
    }
    if (!running && reduceMotion.matches) {
      laptopScreen.draw(2);
      draw(still);
    }
  }

  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    update();
  }).observe(stage);
  document.addEventListener('visibilitychange', update);
  reduceMotion.addEventListener('change', update);

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    renderer.setAnimationLoop(null);
    stage.classList.remove('is-live');
  });

  resize();
  laptopScreen.draw(0);
  phoneScreen.draw(0);
  draw(reduceMotion.matches ? still : 0);
  update();
  requestAnimationFrame(() => stage.classList.add('is-live'));
}

// ---------- Screen textures ----------

function makeScreen(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  return {
    material,
    draw(state) {
      paint(ctx, w, h, state);
      texture.needsUpdate = true;
    },
  };
}

const FONT = '600 {s}px Outfit Variable, system-ui, sans-serif';
const font = (size, weight = 600) => FONT.replace('600', weight).replace('{s}', size);

function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function screenBg(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#16213A');
  g.addColorStop(1, '#0B1120');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawPhone(ctx, w, h, progress) {
  screenBg(ctx, w, h);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = font(26);
  ctx.fillText('TOVI', 28, 62);

  // File tile
  roundRect(ctx, 28, 110, w - 56, 150, 22, '#1E293B');
  roundRect(ctx, 50, 134, 64, 82, 10, '#3B82F6');
  ctx.fillStyle = '#F8FAFC';
  ctx.font = font(20);
  ctx.fillText('Holiday.mov', 128, 168);
  ctx.fillStyle = '#94A3B8';
  ctx.font = font(16, 500);
  ctx.fillText('2.1 GB', 128, 196);

  // Progress
  ctx.fillStyle = '#CBD5E1';
  ctx.font = font(17, 500);
  ctx.fillText(progress > 0.97 ? 'Sent to Laptop' : 'Sending to Laptop', 28, 312);
  roundRect(ctx, 28, 330, w - 56, 10, 5, '#334155');
  roundRect(ctx, 28, 330, Math.max(10, (w - 56) * progress), 10, 5, '#3B82F6');
  ctx.fillStyle = '#64748B';
  ctx.font = font(15, 500);
  ctx.fillText(`${Math.round(progress * 100)}%`, 28, 372);

  // Home indicator
  roundRect(ctx, w / 2 - 44, h - 26, 88, 6, 3, '#475569');
}

const RECEIVED = ['Holiday.mov', 'Scan-0412.pdf', 'IMG_2087.heic'];

function drawLaptop(ctx, w, h, count) {
  screenBg(ctx, w, h);
  // Sidebar
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 120, h);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = font(22);
  ctx.fillText('TOVI', 22, 42);
  for (const [i, label] of ['Pair', 'Devices', 'History'].entries()) {
    if (i === 2) roundRect(ctx, 12, 64 + i * 40, 96, 30, 8, '#1E3A8A');
    ctx.fillStyle = i === 2 ? '#F8FAFC' : '#94A3B8';
    ctx.font = font(15, 500);
    ctx.fillText(label, 24, 84 + i * 40);
  }

  ctx.fillStyle = '#F8FAFC';
  ctx.font = font(20);
  ctx.fillText('Received', 146, 44);

  const rows = Math.max(1, count);
  for (let i = 0; i < 3; i++) {
    const y = 70 + i * 62;
    const present = i < rows;
    roundRect(ctx, 146, y, w - 170, 50, 12, present ? '#1E293B' : 'rgba(30,41,59,0.35)');
    if (!present) continue;
    roundRect(ctx, 160, y + 11, 28, 28, 7, i === 0 ? '#3B82F6' : '#334155');
    ctx.fillStyle = '#E2E8F0';
    ctx.font = font(15, 500);
    ctx.fillText(RECEIVED[(rows - 1 - i + 3) % 3], 202, y + 31);
    ctx.fillStyle = '#22C55E';
    ctx.font = font(14, 600);
    ctx.fillText('Saved ✓', w - 96, y + 31);
  }
}
