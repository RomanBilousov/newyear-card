/**
 * Полноценная 3D-сцена новогодней ёлки на Three.js (WebGL, PBR-материалы, локальный бандл):
 * - пушистая многоярусная ель из ~1,750 объёмных 3D-лапок хвои + снежные шапки + кора ствола
 * - зеркальные стеклянные 3D-шары с золотыми колпачками и отражениями PMREM
 * - золотая спиральная гирлянда из бусин + ~130 светящихся огоньков с мягкими 3D-ореолами
 * - объёмная гранёная 3D-звезда на верхушке + 7 3D-подарков с бантами на снежном холме
 * - 3D-интерактив: raycasting по веткам (вешает 3D-шарик), по подаркам (прыжок + сюрприз),
 *   по звезде (перезвон + падающая звезда), по небу (настоящие сферические 3D-салюты),
 *   3D-снежный шар и свободное вращение/зум камеры.
 */

import * as THREE from '../vendor/three.module.min.js';

const TAU = Math.PI * 2;

export const SCENE_PRESETS = {
  festive: {
    name: 'festive',
    lights: true,
    garland: true,
    snow: true,
    speed: 0.28,
    skyTop: 0x050a1c,
    skyMid: 0x0e1d44,
    fogColor: 0x081026,
    baubleColors: [0xd92638, 0xf5b935, 0x2563eb, 0x16a34a, 0xe879f9, 0xf8fafc],
    lightColors: [0xffe07d, 0xff5e7e, 0x56d4ff, 0xffa94d, 0xc77dff],
    warmLightHex: 0xffc66d,
    accentLightHex: 0x60a5fa,
  },
  cozy: {
    name: 'cozy',
    lights: true,
    garland: true,
    snow: true,
    speed: 0.20,
    skyTop: 0x070917,
    skyMid: 0x161938,
    fogColor: 0x0a0d20,
    baubleColors: [0xf5c451, 0xd4942a, 0xfff1c9, 0xb91c1c, 0xfbbf24],
    lightColors: [0xffe89e, 0xffc44d, 0xfff4cc, 0xffa838, 0xffd773],
    warmLightHex: 0xffb84d,
    accentLightHex: 0xff8c42,
  },
  reel: {
    name: 'reel',
    lights: true,
    garland: false,
    snow: true,
    speed: 0.34,
    skyTop: 0x040b18,
    skyMid: 0x092434,
    fogColor: 0x061422,
    baubleColors: [0x10b981, 0x34d399, 0xe2e8f0, 0xfde047, 0x059669],
    lightColors: [0x6ee7b7, 0xd1fae5, 0xfef08a, 0x34d399, 0xe0f2fe],
    warmLightHex: 0x6ee7b7,
    accentLightHex: 0x38bdf8,
  },
  frost: {
    name: 'frost',
    lights: true,
    garland: true,
    snow: true,
    speed: 0.30,
    skyTop: 0x040a1e,
    skyMid: 0x0d214f,
    fogColor: 0x071230,
    baubleColors: [0x38bdf8, 0xbae6fd, 0x818cf8, 0xf8fafc, 0xc084fc],
    lightColors: [0x7dd3fc, 0xe0f2fe, 0xa5b4fc, 0x38bdf8, 0xd8b4fe],
    warmLightHex: 0x7dd3fc,
    accentLightHex: 0xa78bfa,
  },
};

const FIREWORK_COLORS = [
  [0xfef08a, 0xfbbf24, 0xffffff],
  [0xf472b6, 0xfb7185, 0xfef08a],
  [0x38bdf8, 0x818cf8, 0xe0f2fe],
  [0x4ade80, 0x86efac, 0xfef08a],
];

function makeRadialTexture(stops, size = 128) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeStarFlareTexture(size = 128) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const h = size / 2;
  const g = ctx.createRadialGradient(h, h, 0, h, h, h);
  g.addColorStop(0, 'rgba(255,255,245,0.95)');
  g.addColorStop(0.16, 'rgba(254,240,138,0.58)');
  g.addColorStop(0.42, 'rgba(250,204,21,0.14)');
  g.addColorStop(0.75, 'rgba(250,204,21,0.02)');
  g.addColorStop(1, 'rgba(250,204,21,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(h, h);
  for (let i = 0; i < 2; i++) {
    ctx.rotate(Math.PI / 2);
    const lg = ctx.createLinearGradient(-h * 0.85, 0, h * 0.85, 0);
    lg.addColorStop(0, 'rgba(255,250,210,0)');
    lg.addColorStop(0.42, 'rgba(255,250,210,0.30)');
    lg.addColorStop(0.5, 'rgba(255,255,255,0.85)');
    lg.addColorStop(0.58, 'rgba(255,250,210,0.30)');
    lg.addColorStop(1, 'rgba(255,250,210,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(-h * 0.85, -1.2, size * 0.85, 2.4);
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/** Создаёт объёмную 3D-лапку хвои (скульптурный пучок из 5 перекрещенных игольчатых веточек) */
function createPineBoughGeometry() {
  const positions = [];
  const normals = [];

  function pushTri(a, b, c) {
    const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
    const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
    let nx = aby * acz - abz * acy;
    let ny = abz * acx - abx * acz;
    let nz = abx * acy - aby * acx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    positions.push(...a, ...b, ...c);
    normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  }

  // Объёмная игольчатая веточка (призма-пирамидка со слегка приподнятым кончиком)
  function addShoot(ox, oy, oz, yaw, pitch, len, w, h) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const xform = (lx, ly, lz) => {
      // pitch around X, then yaw around Y
      const y1 = ly * cp - lz * sp;
      const z1 = ly * sp + lz * cp;
      const x2 = lx * cy + z1 * sy;
      const z2 = -lx * sy + z1 * cy;
      return [ox + x2, oy + y1, oz + z2];
    };

    const baseL = xform(-w * 0.45, 0, 0);
    const baseR = xform(w * 0.45, 0, 0);
    const baseT = xform(0, h * 0.6, 0.04 * len);
    const midL = xform(-w, h * 0.12, len * 0.45);
    const midR = xform(w, h * 0.12, len * 0.45);
    const midT = xform(0, h, len * 0.48);
    const midB = xform(0, -h * 0.35, len * 0.44);
    const tip = xform(0, h * 0.36, len);

    // Верхние и боковые грани
    pushTri(baseL, midL, baseT);
    pushTri(baseT, midL, midT);
    pushTri(baseT, midT, midR);
    pushTri(baseT, midR, baseR);
    pushTri(midL, tip, midT);
    pushTri(midT, tip, midR);
    // Нижние грани для объёма при взгляде снизу
    pushTri(baseL, midB, midL);
    pushTri(baseR, midR, midB);
    pushTri(midL, midB, tip);
    pushTri(midB, midR, tip);
  }

  // Центральная ветка + две пары пушистых боковых побегов (настоящая еловая лапа!)
  addShoot(0, 0, 0, 0, -0.05, 1.0, 0.20, 0.14);
  addShoot(0, 0.02, 0.18, 0.56, 0.04, 0.68, 0.16, 0.11);
  addShoot(0, 0.02, 0.18, -0.56, 0.04, 0.68, 0.16, 0.11);
  addShoot(0, 0.04, 0.46, 0.48, 0.09, 0.52, 0.14, 0.10);
  addShoot(0, 0.04, 0.46, -0.48, 0.09, 0.52, 0.14, 0.10);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return geo;
}

/** Создаёт объёмную гранёную 5-лучевую 3D-звезду */
function createFacetedStarGeometry(outerR = 0.34, innerR = 0.14, depth = 0.10) {
  const positions = [];
  const ring = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    ring.push([Math.cos(a) * r, Math.sin(a) * r, 0]);
  }
  const front = [0, 0, depth];
  const back = [0, 0, -depth];

  for (let i = 0; i < 10; i++) {
    const p1 = ring[i];
    const p2 = ring[(i + 1) % 10];
    positions.push(...front, ...p1, ...p2);
    positions.push(...back, ...p2, ...p1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Генерирует процедурную карту окружения (звёздная ночь + тёплые огни) для бликов на стеклянных шарах */
function createNightEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0a1530);

  // Мягкие отражающие огни в небе и вокруг для реалистичных бликов на ёлочных игрушках
  const panels = [
    { pos: [6, 8, 6],   scale: [5, 5, 1], col: 0xffe4a0 },
    { pos: [-7, 6, 4],  scale: [4, 4, 1], col: 0x93c5fd },
    { pos: [0, 10, -6], scale: [6, 3, 1], col: 0xfff5d6 },
    { pos: [5, 2, -6],  scale: [3, 3, 1], col: 0xf472b6 },
    { pos: [-6, 1, -5], scale: [4, 3, 1], col: 0x38bdf8 },
    { pos: [0, -6, 0],  scale: [12, 12, 1], col: 0x1e3a5f },
  ];
  const box = new THREE.BoxGeometry(1, 1, 1);
  for (const p of panels) {
    const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: p.col }));
    m.position.set(...p.pos);
    m.scale.set(...p.scale);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  }
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  box.dispose();
  return rt.texture;
}

export class AsciiTreeScene {
  constructor(canvas, {
    onStarTap,
    onOrnamentPlaced,
    onFireworkBurst,
    onGiftTap,
    interactive = true,
    ignited = false,
    verticalBias = 0.46,
  } = {}) {
    this.canvas = canvas;
    this.onStarTap = onStarTap || null;
    this.onOrnamentPlaced = onOrnamentPlaced || null;
    this.onFireworkBurst = onFireworkBurst || null;
    this.onGiftTap = onGiftTap || null;
    this.interactive = interactive;
    this.verticalBias = verticalBias;
    this.targetVerticalBias = verticalBias;

    this.state = {
      preset: 'festive',
      playing: true,
      speed: 0.28,
      rotY: 0.45,
      camPolar: 1.38,       // угол наклона камеры (от вертикали)
      targetPolar: 1.38,
      camDist: 9.6,
      targetDist: 9.6,
      dragging: false,
      dragMoved: false,
      lastX: 0,
      lastY: 0,
      velY: 0,
      beatPulse: 0,
      blizzard: 0,
      ignited,
      ignition: ignited ? 1.0 : 0.0,
      userOrnaments: 0,
      cssWidth: 640,
      cssHeight: 480,
      pointerNdcX: 0,
      pointerNdcY: 0,
    };

    this._initRenderer();
    this._initTextures();
    this._initLightingAndSky();
    this._buildSnowGround();
    this._buildTree();
    this._buildGifts();
    this._buildSnowfall();

    this.raycaster = new THREE.Raycaster();
    this.userBaubles = [];     // анимированные шарики, повешенные пользователем
    this.rockets = [];         // 3D-ракеты фейерверков
    this.bursts = [];          // сферические 3D-взрывы фейерверков и искр
    this.shootingStars = [];   // 3D-падающие звёзды
    this.wishFloatEl = null;

    this._raf = 0;
    this._lastTime = performance.now();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(canvas);
    this.resize();
    if (interactive) this._bindPointer();
    this.applyPreset('festive');
    this._loop(this._lastTime);
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050a1a);
    this.scene.fog = new THREE.FogExp2(0x060b1d, 0.068);
    this.scene.environment = createNightEnvMap(this.renderer);

    this.camera = new THREE.PerspectiveCamera(40, 1.33, 0.1, 120);

    // Главная вращающаяся группа (ёлка + подарки + шарики)
    this.treeGroup = new THREE.Group();
    this.scene.add(this.treeGroup);
  }

  _initTextures() {
    this.glowTex = makeRadialTexture([
      [0.0, 'rgba(255,255,255,1)'],
      [0.22, 'rgba(255,255,255,0.75)'],
      [0.52, 'rgba(255,255,255,0.18)'],
      [1.0, 'rgba(255,255,255,0)'],
    ], 128);

    this.snowTex = makeRadialTexture([
      [0.0, 'rgba(255,255,255,0.96)'],
      [0.45, 'rgba(220,238,255,0.55)'],
      [1.0, 'rgba(200,225,255,0)'],
    ], 64);

    this.starFlareTex = makeStarFlareTexture(128);
  }

  _initLightingAndSky() {
    // Мягкий лунный свет неба и снега
    this.hemiLight = new THREE.HemisphereLight(0x7ca6e8, 0x0b1326, 0.52);
    this.scene.add(this.hemiLight);

    // Основной лунный свет с мягкими тенями
    this.moonLight = new THREE.DirectionalLight(0xbcd6ff, 0.82);
    this.moonLight.position.set(5.5, 9.5, 6.5);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.set(1024, 1024);
    this.moonLight.shadow.camera.near = 2;
    this.moonLight.shadow.camera.far = 24;
    this.moonLight.shadow.camera.left = -4.2;
    this.moonLight.shadow.camera.right = 4.2;
    this.moonLight.shadow.camera.top = 5.5;
    this.moonLight.shadow.camera.bottom = -2.2;
    this.moonLight.shadow.bias = -0.001;
    this.scene.add(this.moonLight);

    // Холодный контурный свет сзади-слева для 3D-объёма хвои
    this.rimLight = new THREE.DirectionalLight(0x60a5fa, 0.65);
    this.rimLight.position.set(-6, 5, -5);
    this.scene.add(this.rimLight);

    // Живые внутренние огни ёлки (разгораются при «Зажечь ёлку» и дышат под колокольчики)
    this.treeLightLow = new THREE.PointLight(0xffc66d, 0, 7.5, 1.7);
    this.treeLightLow.position.set(0.6, 1.25, 0.9);
    this.treeGroup.add(this.treeLightLow);

    this.treeLightMid = new THREE.PointLight(0xffb85c, 0, 7.0, 1.7);
    this.treeLightMid.position.set(-0.7, 2.55, 0.6);
    this.treeGroup.add(this.treeLightMid);

    this.treeLightAccent = new THREE.PointLight(0x60a5fa, 0, 6.5, 1.8);
    this.treeLightAccent.position.set(0.4, 2.9, -0.7);
    this.treeGroup.add(this.treeLightAccent);

    this.starLight = new THREE.PointLight(0xffe484, 0, 6.0, 1.6);
    this.starLight.position.set(0, 4.55, 0);
    this.treeGroup.add(this.starLight);

    // Вспышка света от 3D-фейерверка
    this.fwLight = new THREE.PointLight(0xfef08a, 0, 16, 1.4);
    this.scene.add(this.fwLight);

    // 3D-купол звёздного неба (900 звёзд)
    const starCount = 900;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const c = new THREE.Color();
    for (let i = 0; i < starCount; i++) {
      const r = 30 + Math.random() * 28;
      const theta = Math.random() * TAU;
      const phi = Math.acos(Math.random() * 0.88 + 0.05);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) - 1.5;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const tint = Math.random();
      if (tint < 0.2) c.setHex(0xfef08a);
      else if (tint < 0.5) c.setHex(0xbae6fd);
      else c.setHex(0xffffff);
      const bright = 0.45 + Math.random() * 0.55;
      starCol[i * 3] = c.r * bright;
      starCol[i * 3 + 1] = c.g * bright;
      starCol[i * 3 + 2] = c.b * bright;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.42,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.starfield = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starfield);
  }

  _buildSnowGround() {
    // Скульптурная заснеженная поляна, плавно уходящая в ночной туман
    const groundGeo = new THREE.CircleGeometry(24, 64, 0, TAU);
    groundGeo.rotateX(-Math.PI / 2);
    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const mound = 0.24 * Math.exp(-r * r * 0.16);
      const wave = 0.07 * Math.sin(x * 0.55) * Math.cos(z * 0.55) * Math.min(1, r * 0.25);
      pos.setY(i, mound + wave - 0.18);
    }
    groundGeo.computeVertexNormals();

    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x8eaad0,
      roughness: 0.86,
      metalness: 0.04,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Тёплый прожектор на заснеженную поляну и подарки вокруг ёлки
    this.gladeSpot = new THREE.SpotLight(0xdbeafe, 2.2, 14, Math.PI * 0.34, 0.85, 1.5);
    this.gladeSpot.position.set(0, 7.5, 2.5);
    this.gladeSpot.target.position.set(0, 0.2, 0.4);
    this.scene.add(this.gladeSpot, this.gladeSpot.target);

    // Морозные искринки на снегу под ёлкой
    const glintN = 140;
    const gPos = new Float32Array(glintN * 3);
    for (let i = 0; i < glintN; i++) {
      const a = Math.random() * TAU;
      const r = 0.4 + Math.sqrt(Math.random()) * 5.2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const y = 0.24 * Math.exp(-r * r * 0.16) - 0.14;
      gPos[i * 3] = x; gPos[i * 3 + 1] = y; gPos[i * 3 + 2] = z;
    }
    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
    const gMat = new THREE.PointsMaterial({
      size: 0.12,
      color: 0xe0f2fe,
      map: this.glowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.snowGlints = new THREE.Points(gGeo, gMat);
    this.treeGroup.add(this.snowGlints);
  }

  _buildTree() {
    let seed = 20261227;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    // 1. Деревянный ствол
    const trunkGeo = new THREE.CylinderGeometry(0.06, 0.22, 3.85, 14);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x4a2e1b,
      roughness: 0.92,
      metalness: 0.02,
    });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.98;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    this.treeGroup.add(trunk);

    // 2. Пышная 3D-крона из ~1,750 объёмных инстансированных еловых лапок + снежная присыпка!
    const boughGeo = createPineBoughGeometry();
    const boughMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.04,
      flatShading: true,
    });

    const boughTransforms = [];
    const snowTransforms = [];
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    const treeBottomY = 0.56;
    const treeHeight = 3.72;
    const radiusAt = (h) => 1.56 * Math.pow(Math.max(0.02, 1 - h * 0.94), 1.05) + 0.06;

    // 15 густых, органично переплетённых ярусов с разным вылетом (скульптурные юбки!)
    const rings = 16;
    for (let rIdx = 0; rIdx < rings; rIdx++) {
      const h = rIdx / (rings - 1);
      const yBase = treeBottomY + h * treeHeight;
      // Лёгкая волна ярусов, чтобы ель читалась пышной и многослойной
      const tierWave = 0.86 + 0.20 * Math.pow(1 - ((h * 6.5) % 1), 0.75);
      const maxR = radiusAt(h) * tierWave;
      const countInRing = Math.max(8, Math.round(52 * (1 - h * 0.72) + 6));
      const twist = rIdx * 2.39996;

      // Два радиальных слоя: внутренний объём (тёмно-хвойный) и внешние пышные лапы (свежий изумруд)
      for (let layer = 0; layer < 2; layer++) {
        const count = layer === 0 ? Math.round(countInRing * 0.55) : countInRing;
        for (let b = 0; b < count; b++) {
          const a = twist + (b / count) * TAU + (rand() - 0.5) * 0.28;
          const rFrac = layer === 0 ? (0.12 + rand() * 0.34) : (0.32 + rand() * 0.42);
          const rad = maxR * rFrac;
          const bLen = maxR * (layer === 0 ? 0.55 : (0.58 + 0.22 * rand()));
          const scaleXZ = Math.max(0.24, bLen * 0.92);
          const scaleY = Math.max(0.24, bLen * (0.78 + 0.25 * rand()));

          const x = Math.cos(a) * rad * 0.55;
          const z = Math.sin(a) * rad * 0.55;
          const y = yBase + (rand() - 0.5) * 0.14;

          dummy.position.set(x, y, z);
          dummy.rotation.set(0, 0, 0);
          dummy.rotation.order = 'YXZ';
          // Направление наружу от ствола + естественный прогиб лапы вниз
          dummy.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
          dummy.rotation.x = 0.26 + 0.24 * (1 - h) + (rand() - 0.5) * 0.16;
          dummy.rotation.z = (rand() - 0.5) * 0.24;
          dummy.scale.set(scaleXZ, scaleY, scaleXZ * 1.15);
          dummy.updateMatrix();

          // Глубокая бархатная хвоя: тёмно-изумрудная внутри -> насыщенный лесной зелёный снаружи
          const shade = layer === 0 ? (0.34 + 0.20 * rand()) : (0.58 + 0.32 * rand());
          const fresh = (1 - layer * 0.1) * (0.16 + 0.45 * h + 0.30 * rand());
          col.setRGB(
            (0.015 + fresh * 0.055) * shade,
            (0.145 + fresh * 0.20) * shade,
            (0.055 + fresh * 0.075) * shade
          );

          boughTransforms.push({ matrix: dummy.matrix.clone(), color: col.clone() });

          // Деликатная снежная изморозь поверх ~22% наружных веток
          if (layer === 1 && rand() < 0.22) {
            const tipDist = rad * 0.55 + bLen * 0.70;
            dummy.position.set(
              Math.cos(a) * tipDist,
              y - bLen * Math.sin(dummy.rotation.x) * 0.54 + 0.045,
              Math.sin(a) * tipDist
            );
            dummy.rotation.set(0.16 + (rand() - 0.5) * 0.18, a, (rand() - 0.5) * 0.18);
            const ss = 0.055 + 0.065 * (1 - h * 0.55) * rand();
            dummy.scale.set(ss * 1.35, ss * 0.28, ss * 1.15);
            dummy.updateMatrix();
            snowTransforms.push(dummy.matrix.clone());
          }
        }
      }
    }

    // Острая пушистая макушка под звездой
    for (let i = 0; i < 24; i++) {
      const u = i / 24;
      const a = i * 2.39996;
      dummy.position.set(0, 4.02 + u * 0.32, 0);
      dummy.rotation.order = 'YXZ';
      dummy.rotation.set(-0.35 - u * 0.55, a, 0);
      const sc = 0.26 * (1 - u * 0.65);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      col.setRGB(0.07, 0.38, 0.14);
      boughTransforms.push({ matrix: dummy.matrix.clone(), color: col.clone() });
    }

    this.needlesMesh = new THREE.InstancedMesh(boughGeo, boughMat, boughTransforms.length);
    this.needlesMesh.castShadow = true;
    this.needlesMesh.receiveShadow = true;
    for (let i = 0; i < boughTransforms.length; i++) {
      this.needlesMesh.setMatrixAt(i, boughTransforms[i].matrix);
      this.needlesMesh.setColorAt(i, boughTransforms[i].color);
    }
    this.needlesMesh.instanceMatrix.needsUpdate = true;
    if (this.needlesMesh.instanceColor) this.needlesMesh.instanceColor.needsUpdate = true;
    this.treeGroup.add(this.needlesMesh);

    // Снежные шапки на ветках
    const snowCapGeo = new THREE.DodecahedronGeometry(1, 1);
    const snowCapMat = new THREE.MeshStandardMaterial({
      color: 0xeaf4ff,
      roughness: 0.62,
      metalness: 0.04,
      flatShading: true,
    });
    this.snowCapsMesh = new THREE.InstancedMesh(snowCapGeo, snowCapMat, snowTransforms.length);
    this.snowCapsMesh.receiveShadow = true;
    for (let i = 0; i < snowTransforms.length; i++) {
      this.snowCapsMesh.setMatrixAt(i, snowTransforms[i]);
    }
    this.snowCapsMesh.instanceMatrix.needsUpdate = true;
    this.treeGroup.add(this.snowCapsMesh);

    // 3. Золотая спиральная гирлянда из бусин (280 блестящих золотых бусин с провисанием)
    const beadN = 280;
    const beadGeo = new THREE.SphereGeometry(0.036, 10, 8);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0xf7c948,
      metalness: 0.92,
      roughness: 0.18,
      emissive: 0x5c3a00,
      emissiveIntensity: 0.25,
    });
    this.garlandMesh = new THREE.InstancedMesh(beadGeo, beadMat, beadN);
    this.garlandData = [];
    for (let i = 0; i < beadN; i++) {
      const k = 0.03 + 0.89 * (i / (beadN - 1));
      const a = TAU * 5.2 * k + 0.4;
      const swag = 0.11 * Math.abs(Math.sin(a * 2.5)) * (1 - 0.55 * k);
      const r = radiusAt(k) * 0.98 + 0.05;
      const y = treeBottomY + k * treeHeight - swag;
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.rotation.set(0, 0, 0);
      const sc = 0.85 + 0.35 * (1 - k);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      this.garlandMesh.setMatrixAt(i, dummy.matrix);
      this.garlandData.push({ y, baseMatrix: dummy.matrix.clone() });
    }
    this.garlandMesh.instanceMatrix.needsUpdate = true;
    this.treeGroup.add(this.garlandMesh);

    // 4. Зеркальные стеклянные 3D-шары (62 шт.) с золотыми колпачками
    this.baubleGeo = new THREE.SphereGeometry(0.115, 20, 16);
    this.capGeo = new THREE.CylinderGeometry(0.030, 0.036, 0.042, 10);
    this.capMat = new THREE.MeshStandardMaterial({ color: 0xf7c948, metalness: 0.92, roughness: 0.18 });

    this.baubleMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.76,
      roughness: 0.13,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
    });

    const baubleCount = 62;
    this.baublesMesh = new THREE.InstancedMesh(this.baubleGeo, this.baubleMat, baubleCount);
    this.baublesMesh.castShadow = true;
    const capsMesh = new THREE.InstancedMesh(this.capGeo, this.capMat, baubleCount);
    this.baubleMeta = [];

    for (let i = 0; i < baubleCount; i++) {
      const k = 0.04 + 0.86 * Math.pow(i / (baubleCount - 1), 0.92);
      const a = i * 2.39996 + (rand() - 0.5) * 0.35;
      const r = radiusAt(k) * (0.86 + 0.14 * rand()) + 0.04;
      const y = treeBottomY + k * treeHeight + (rand() - 0.5) * 0.14;
      const sc = (0.78 + 0.42 * rand()) * (1.05 - k * 0.25);

      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.rotation.set(0, a, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      this.baublesMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.y += 0.112 * sc;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      capsMesh.setMatrixAt(i, dummy.matrix);

      this.baubleMeta.push({ colorIdx: i % 6, y });
    }
    this.baublesMesh.instanceMatrix.needsUpdate = true;
    capsMesh.instanceMatrix.needsUpdate = true;
    this.treeGroup.add(this.baublesMesh);
    this.treeGroup.add(capsMesh);

    // 5. Светящаяся 3D-гирлянда из 130 лампочек с мягкими аддитивными ореолами
    this.fairyLights = [];
    const bulbGeo = new THREE.SphereGeometry(0.034, 8, 8);
    const fairyCount = 132;
    for (let i = 0; i < fairyCount; i++) {
      const k = 0.02 + 0.92 * (i / (fairyCount - 1));
      const a = TAU * 6.8 * k + 1.8;
      const swag = 0.09 * Math.abs(Math.sin(a * 2.5)) * (1 - 0.5 * k);
      const r = radiusAt(k) * (0.94 + 0.08 * Math.sin(i * 1.7)) + 0.08;
      const y = treeBottomY + k * treeHeight - swag;

      const mat = new THREE.MeshBasicMaterial({ color: 0xffe07d });
      const mesh = new THREE.Mesh(bulbGeo, mat);
      mesh.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      this.treeGroup.add(mesh);

      const sprMat = new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0xffe07d,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(sprMat);
      sprite.position.copy(mesh.position);
      sprite.scale.set(0.36, 0.36, 1);
      this.treeGroup.add(sprite);

      this.fairyLights.push({
        mesh,
        mat,
        sprite,
        sprMat,
        y,
        colorIdx: i % 5,
        phase: rand() * TAU,
        freq: 1.8 + rand() * 3.0,
      });
    }

    // 6. Объёмная перекрещенная 3D-звезда на макушке (объёмная с любого угла!)
    this.starGroup = new THREE.Group();
    this.starGroup.position.set(0, 4.50, 0);
    const starGeo = createFacetedStarGeometry(0.34, 0.145, 0.095);
    this.starMat = new THREE.MeshStandardMaterial({
      color: 0xffdf6b,
      metalness: 0.88,
      roughness: 0.14,
      emissive: 0xffb703,
      emissiveIntensity: 0.45,
    });
    this.starMesh = new THREE.Group();
    const starPlaneA = new THREE.Mesh(starGeo, this.starMat);
    const starPlaneB = new THREE.Mesh(starGeo, this.starMat);
    starPlaneB.rotation.y = Math.PI / 2;
    this.starMesh.add(starPlaneA, starPlaneB);
    this.starGroup.add(this.starMesh);

    this.starGlowMat = new THREE.SpriteMaterial({
      map: this.starFlareTex,
      color: 0xfff3b0,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starGlow = new THREE.Sprite(this.starGlowMat);
    this.starGlow.scale.set(1.25, 1.25, 1);
    this.starGroup.add(this.starGlow);
    this.treeGroup.add(this.starGroup);
  }

  _buildGifts() {
    // 7 объёмных 3D-подарков с лентами и бантами вокруг подножия ёлки (хорошо видны и кликабельны!)
    this.giftBoxes = [];
    const specs = [
      { pos: [1.18, 0.02, 1.28],  size: [0.54, 0.44, 0.54], rot: 0.35,  box: 0xc81e32, ribbon: 0xf7c948 },
      { pos: [-1.25, 0.02, 1.15], size: [0.60, 0.36, 0.46], rot: -0.42, box: 0x1e3a8a, ribbon: 0xe2e8f0 },
      { pos: [0.36, 0.03, 1.62],  size: [0.40, 0.34, 0.40], rot: 0.18,  box: 0x15803d, ribbon: 0xfde047 },
      { pos: [-0.46, 0.03, 1.54], size: [0.42, 0.50, 0.40], rot: 0.65,  box: 0xf8fafc, ribbon: 0xdc2626 },
      { pos: [1.56, 0.01, -0.35], size: [0.52, 0.40, 0.48], rot: -0.28, box: 0x6d28d9, ribbon: 0xf7c948 },
      { pos: [-1.48, 0.01, -0.48],size: [0.48, 0.44, 0.48], rot: 0.50,  box: 0xb45309, ribbon: 0xfef08a },
      { pos: [0.15, 0.01, -1.52], size: [0.56, 0.38, 0.46], rot: -0.15, box: 0xbe123c, ribbon: 0xfef08a },
    ];

    const bowLoopGeo = new THREE.TorusGeometry(0.065, 0.020, 8, 16);

    for (const sp of specs) {
      const grp = new THREE.Group();
      const [w, h, d] = sp.size;
      const baseY = sp.pos[1] + h * 0.5;
      grp.position.set(sp.pos[0], baseY, sp.pos[2]);
      grp.rotation.y = sp.rot;

      const boxMat = new THREE.MeshStandardMaterial({ color: sp.box, roughness: 0.42, metalness: 0.12 });
      const ribMat = new THREE.MeshStandardMaterial({ color: sp.ribbon, roughness: 0.24, metalness: 0.72 });

      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
      body.castShadow = true;
      body.receiveShadow = true;
      grp.add(body);

      // Крышка чуть шире для реализма коробки
      const lid = new THREE.Mesh(new THREE.BoxGeometry(w * 1.05, h * 0.18, d * 1.05), boxMat);
      lid.position.y = h * 0.44;
      lid.castShadow = true;
      grp.add(lid);

      // Две перекрещенные металлические ленты
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.07, h * 1.04, Math.min(w, d) * 0.16), ribMat);
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w, d) * 0.16, h * 1.04, d * 1.07), ribMat);
      grp.add(rib1, rib2);

      // Бантик сверху
      for (let k = 0; k < 2; k++) {
        const loop = new THREE.Mesh(bowLoopGeo, ribMat);
        loop.position.set(k === 0 ? -0.055 : 0.055, h * 0.56, 0);
        loop.rotation.set(0.35, k === 0 ? 0.4 : -0.4, k === 0 ? 0.55 : -0.55);
        grp.add(loop);
      }

      grp.userData = { isGift: true, baseY, hop: 0 };
      this.treeGroup.add(grp);
      this.giftBoxes.push(grp);
    }
  }

  _buildSnowfall() {
    this.snowCount = 950;
    const pos = new Float32Array(this.snowCount * 3);
    this.snowVel = new Float32Array(this.snowCount * 3);
    for (let i = 0; i < this.snowCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 1] = Math.random() * 11;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 18;
      this.snowVel[i * 3] = (Math.random() - 0.5) * 0.35;
      this.snowVel[i * 3 + 1] = -(0.55 + Math.random() * 0.85);
      this.snowVel[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.snowMat = new THREE.PointsMaterial({
      size: 0.15,
      map: this.snowTex,
      color: 0xe6f2ff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.snowPoints = new THREE.Points(geo, this.snowMat);
    this.scene.add(this.snowPoints);
  }

  _bindPointer() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      this.state.dragging = true;
      this.state.dragMoved = false;
      this.state.lastX = e.clientX;
      this.state.lastY = e.clientY;
      this.state.velY = 0;
      c.setPointerCapture(e.pointerId);
    });

    c.addEventListener('pointermove', (e) => {
      const rect = c.getBoundingClientRect();
      this.state.pointerNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.state.pointerNdcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (!this.state.dragging) return;
      const dx = e.clientX - this.state.lastX;
      const dy = e.clientY - this.state.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 4) this.state.dragMoved = true;
      this.state.lastX = e.clientX;
      this.state.lastY = e.clientY;

      this.state.rotY += dx * 0.0095;
      this.state.targetPolar = Math.max(0.75, Math.min(1.52, this.state.targetPolar - dy * 0.006));
      this.state.velY = dx * 0.0075;
    });

    const onUp = (e) => {
      if (this.state.dragging && !this.state.dragMoved && this.state.ignited) {
        this._handleSceneTap(e.clientX, e.clientY);
      }
      this.state.dragging = false;
    };
    c.addEventListener('pointerup', onUp);
    c.addEventListener('pointercancel', () => { this.state.dragging = false; });

    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.state.targetDist = Math.max(5.2, Math.min(12.2, this.state.targetDist + e.deltaY * 0.0055));
    }, { passive: false });
  }

  _handleSceneTap(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);

    // 1. Клик по 3D-звезде на макушке
    const starHits = this.raycaster.intersectObject(this.starGroup, true);
    if (starHits.length > 0) {
      const worldPos = new THREE.Vector3();
      this.starGroup.getWorldPosition(worldPos);
      this._spawn3DBurst(worldPos, 48, [0xfef08a, 0xfbbf24, 0xffffff]);
      this.launchShootingStar('');
      if (this.onStarTap) this.onStarTap();
      return;
    }

    // 2. Клик по 3D-подаркам под ёлкой!
    const giftHits = this.raycaster.intersectObjects(this.giftBoxes, true);
    if (giftHits.length > 0) {
      let obj = giftHits[0].object;
      while (obj.parent && !obj.userData.isGift) obj = obj.parent;
      if (obj.userData.isGift) {
        obj.userData.hop = 1.0;
        const wp = new THREE.Vector3();
        obj.getWorldPosition(wp);
        wp.y += 0.28;
        this._spawn3DBurst(wp, 32, [0xfef08a, 0xf472b6, 0xffffff]);
        if (this.onGiftTap) this.onGiftTap();
        return;
      }
    }

    // 3. Клик по любой 3D-ветке ёлки -> вешаем настоящий блестящий 3D-шарик в точную 3D-точку!
    const treeHits = this.raycaster.intersectObject(this.needlesMesh, false);
    if (treeHits.length > 0) {
      const hit = treeHits[0];
      const localPt = this.treeGroup.worldToLocal(hit.point.clone());
      // Чуть выносим наружу от оси ствола, чтобы шарик красиво сидел на кончике ветки
      const radial = Math.hypot(localPt.x, localPt.z) || 0.01;
      localPt.x *= (radial + 0.09) / radial;
      localPt.z *= (radial + 0.09) / radial;
      this._addUserBauble(localPt);
      return;
    }

    // 4. Клик по пустому звёздному небу -> запускаем 3D-ракету салюта в точку клика!
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 3.8);
    const target3D = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(plane, target3D)) {
      target3D.y = Math.max(1.8, Math.min(6.2, target3D.y));
      target3D.x = Math.max(-6.5, Math.min(6.5, target3D.x));
      this._launch3DFirework(target3D);
    }
  }

  _addUserBauble(localPos) {
    const preset = SCENE_PRESETS[this.state.preset] || SCENE_PRESETS.festive;
    const hex = preset.baubleColors[this.state.userOrnaments % preset.baubleColors.length];
    this.state.userOrnaments += 1;

    const grp = new THREE.Group();
    grp.position.copy(localPos);

    const mat = new THREE.MeshPhysicalMaterial({
      color: hex,
      metalness: 0.78,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      emissive: hex,
      emissiveIntensity: 0.22,
    });
    const sphere = new THREE.Mesh(this.baubleGeo, mat);
    const cap = new THREE.Mesh(this.capGeo, this.capMat);
    cap.position.y = 0.115;

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTex,
      color: hex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    halo.scale.set(0.46, 0.46, 1);

    grp.add(sphere, cap, halo);
    grp.scale.set(0.01, 0.01, 0.01);
    this.treeGroup.add(grp);
    this.userBaubles.push({ grp, age: 0, halo });

    const wp = this.treeGroup.localToWorld(localPos.clone());
    this._spawn3DBurst(wp, 26, [hex, 0xfef08a, 0xffffff]);
    this.pulseBeat(0.55);

    const normHeight = Math.max(0, Math.min(1, (localPos.y - 0.55) / 3.7));
    if (this.onOrnamentPlaced) this.onOrnamentPlaced(this.state.userOrnaments, normHeight);
  }

  _spawn3DBurst(worldPos, count = 56, colors = [0xfef08a, 0xf472b6, 0x38bdf8, 0xffffff]) {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const tmpCol = new THREE.Color();

    for (let i = 0; i < count; i++) {
      pos[i * 3] = worldPos.x;
      pos[i * 3 + 1] = worldPos.y;
      pos[i * 3 + 2] = worldPos.z;

      // Сферическое распределение скоростей настоящего 3D-салюта
      const u = Math.random();
      const v = Math.random();
      const theta = u * TAU;
      const phi = Math.acos(2 * v - 1);
      const spd = 1.4 + Math.random() * 2.8;
      vel[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
      vel[i * 3 + 1] = Math.cos(phi) * spd + 0.55;
      vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;

      tmpCol.setHex(colors[i % colors.length]);
      col[i * 3] = tmpCol.r;
      col[i * 3 + 1] = tmpCol.g;
      col[i * 3 + 2] = tmpCol.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.28,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.bursts.push({ points, geo, mat, vel, life: 1.55, maxLife: 1.55 });
  }

  _launch3DFirework(target3D) {
    const pal = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    const start = new THREE.Vector3(target3D.x + (Math.random() - 0.5) * 1.4, -0.2, target3D.z);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTex,
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    spr.position.copy(start);
    spr.scale.set(0.38, 0.38, 1);
    this.scene.add(spr);
    this.rockets.push({ spr, start, target: target3D.clone(), progress: 0, duration: 0.52 + Math.random() * 0.2, pal });
  }

  // Публичный API (полностью совместим с card-app.js!)
  applyPreset(key) {
    const p = SCENE_PRESETS[key] || SCENE_PRESETS.festive;
    this.state.preset = p.name;
    this.state.speed = p.speed;

    this.scene.background.setHex(p.skyTop);
    this.scene.fog.color.setHex(p.fogColor);
    this.treeLightLow.color.setHex(p.warmLightHex);
    this.treeLightMid.color.setHex(p.warmLightHex);
    this.treeLightAccent.color.setHex(p.accentLightHex);
    this.garlandMesh.visible = p.garland;

    const c = new THREE.Color();
    for (let i = 0; i < this.baubleMeta.length; i++) {
      c.setHex(p.baubleColors[this.baubleMeta[i].colorIdx % p.baubleColors.length]);
      this.baublesMesh.setColorAt(i, c);
    }
    if (this.baublesMesh.instanceColor) this.baublesMesh.instanceColor.needsUpdate = true;

    for (const fl of this.fairyLights) {
      const hex = p.lightColors[fl.colorIdx % p.lightColors.length];
      fl.mat.color.setHex(hex);
      fl.sprMat.color.setHex(hex);
    }
  }

  setVerticalBias(bias) {
    this.targetVerticalBias = bias;
  }

  ignite() {
    this.state.ignited = true;
    const starWp = new THREE.Vector3();
    this.starGroup.getWorldPosition(starWp);
    this._spawn3DBurst(starWp, 56, [0xfef08a, 0xfbbf24, 0xffffff, 0x86efac]);
  }

  setIgnitedImmediate(flag) {
    this.state.ignited = flag;
    this.state.ignition = flag ? 1.0 : 0.0;
  }

  pulseBeat(amount = 0.45) {
    this.state.beatPulse = Math.min(1.0, this.state.beatPulse + amount);
  }

  spawnSparkBurst() {
    const wp = new THREE.Vector3();
    this.starGroup.getWorldPosition(wp);
    this._spawn3DBurst(wp, 42, [0xfef08a, 0xfbbf24, 0xffffff, 0x93c5fd]);
  }

  launchFireworkSalvo() {
    const spots = [
      new THREE.Vector3(-3.3, 4.3, -3.5),
      new THREE.Vector3(3.4, 4.5, -3.8),
      new THREE.Vector3(-2.4, 3.1, -3.0),
      new THREE.Vector3(2.6, 3.3, -3.2),
    ];
    spots.forEach((pt, idx) => {
      setTimeout(() => {
        const jitter = new THREE.Vector3((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.5, 0);
        this._launch3DFirework(pt.clone().add(jitter));
      }, idx * 240);
    });
  }

  triggerSnowGlobe() {
    this.state.blizzard = 1.0;
    this.state.velY = (this.state.velY >= 0 ? 1 : -1) * 0.14;
    this.pulseBeat(0.85);
    // Взбрасываем часть снежинок вверх для реального эффекта перевёрнутого снежного шара!
    const pos = this.snowPoints.geometry.attributes.position;
    for (let i = 0; i < this.snowCount; i += 2) {
      this.snowVel[i * 3] = (Math.random() - 0.5) * 4.5;
      this.snowVel[i * 3 + 1] = 1.8 + Math.random() * 2.5;
      this.snowVel[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
    }
    pos.needsUpdate = true;
  }

  launchShootingStar(wishText = '') {
    const leftToRight = Math.random() > 0.25;
    const start = new THREE.Vector3(leftToRight ? -7.5 : 7.5, 4.4, -4.5);
    const vel = new THREE.Vector3(leftToRight ? 6.5 : -6.5, 0.75, 0);

    const head = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.starFlareTex,
      color: 0xfff3b0,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    head.position.copy(start);
    head.scale.set(1.1, 1.1, 1);
    this.scene.add(head);

    this.shootingStars.push({ head, vel, life: 2.3, maxLife: 2.3, sparkAcc: 0, text: wishText });
    this.spawnSparkBurst();
    this.pulseBeat(0.95);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    this.state.cssWidth = Math.floor(rect.width);
    this.state.cssHeight = Math.floor(rect.height);
    this.camera.aspect = rect.width / rect.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(rect.width, rect.height, false);
  }

  _loop(now) {
    this._raf = requestAnimationFrame((ts) => this._loop(ts));
    const dt = Math.min(0.05, (now - this._lastTime) / 1000);
    this._lastTime = now;
    const t = now / 1000;
    const st = this.state;

    st.beatPulse = Math.max(0, st.beatPulse - dt * 2.1);
    st.blizzard = Math.max(0, st.blizzard - dt * 0.25);
    this.verticalBias += (this.targetVerticalBias - this.verticalBias) * Math.min(1, dt * 6);
    if (st.ignited && st.ignition < 1.0) {
      st.ignition = Math.min(1.0, st.ignition + dt * 0.58);
    }

    // Плавная камера (адаптирует дистанцию под портрет/ландшафт + сдвиг вверх, чтобы 3D-подарки были видны над карточкой!)
    const isPortrait = st.cssHeight > st.cssWidth * 1.05;
    const aspectScale = isPortrait ? 1.28 : 1.18;
    st.camDist += (st.targetDist * aspectScale - st.camDist) * Math.min(1, dt * 7);
    st.camPolar += (st.targetPolar - st.camPolar) * Math.min(1, dt * 7);

    if (!st.dragging) {
      if (st.playing) {
        st.rotY += dt * st.speed * (st.ignited ? 1.0 : 0.35);
      }
      if (Math.abs(st.velY) > 0.0004) {
        st.rotY += st.velY;
        st.velY *= 0.94;
      }
    }

    this.treeGroup.rotation.y = st.rotY;
    this.starfield.rotation.y = t * 0.008;

    // Чем ниже verticalBias (карточка открыта), тем ниже точка взгляда -> ёлка и подарки поднимаются выше над карточкой!
    const lookBase = isPortrait ? 2.15 : 1.88;
    const lookY = lookBase + (this.verticalBias - 0.44) * 5.8;
    this.camera.position.set(
      0,
      lookY + Math.cos(st.camPolar) * st.camDist,
      Math.sin(st.camPolar) * st.camDist
    );
    this.camera.lookAt(0, lookY, 0);

    // Волна зажигания огней снизу вверх + музыкальная пульсация!
    const waveY = 0.2 + st.ignition * 4.7;
    const beat = st.beatPulse;
    const ig = st.ignition;

    this.treeLightLow.intensity = ig * (3.0 + beat * 2.0);
    this.treeLightMid.intensity = ig * (2.5 + beat * 1.6);
    this.treeLightAccent.intensity = ig * (1.7 + beat * 1.3);
    this.starLight.intensity = Math.max(0.25, ig * (3.2 + beat * 2.5));
    this.starMat.emissiveIntensity = 0.28 + ig * (1.15 + beat * 0.95);
    this.starGlowMat.opacity = 0.18 + ig * (0.58 + beat * 0.25);
    const starSc = 1.15 + ig * 0.35 + beat * 0.30;
    this.starGlow.scale.set(starSc, starSc, 1);
    this.starMesh.rotation.y = t * 0.55;

    for (let i = 0; i < this.fairyLights.length; i++) {
      const fl = this.fairyLights[i];
      const lit = st.ignited ? Math.max(0, Math.min(1, (waveY - fl.y) * 1.6)) : 0;
      const tw = 0.52 + 0.48 * Math.sin(t * fl.freq + fl.phase);
      const glow = lit * (0.48 + 0.52 * tw + beat * 0.35);
      fl.mesh.visible = lit > 0.04;
      fl.sprMat.opacity = Math.min(1, glow * 0.88);
      const s = 0.26 + 0.24 * glow;
      fl.sprite.scale.set(s, s, 1);
    }

    // Упругая анимация появления шариков, повешенных пользователем
    for (let i = 0; i < this.userBaubles.length; i++) {
      const ub = this.userBaubles[i];
      if (ub.age < 0.55) {
        ub.age += dt;
        const p = Math.min(1, ub.age / 0.42);
        const bounce = p < 0.65 ? (p / 0.65) * 1.18 : 1.18 - ((p - 0.65) / 0.35) * 0.18;
        ub.grp.scale.setScalar(bounce);
      }
      ub.halo.material.opacity = 0.45 + 0.35 * Math.sin(t * 3.2 + i) + beat * 0.25;
    }

    // Прыжок подарков при клике
    for (const g of this.giftBoxes) {
      if (g.userData.hop > 0) {
        g.userData.hop = Math.max(0, g.userData.hop - dt * 2.0);
        const hVal = Math.sin(g.userData.hop * Math.PI);
        g.position.y = g.userData.baseY + hVal * 0.42;
        g.rotation.y += dt * 4.5 * hVal;
      } else {
        g.position.y = g.userData.baseY;
      }
    }

    // 3D-снегопад + физика вихря «Снежного шара»
    const snowAttr = this.snowPoints.geometry.attributes.position;
    const arr = snowAttr.array;
    const windX = Math.sin(t * 0.35) * 0.25 + this.state.pointerNdcX * 0.45;
    for (let i = 0; i < this.snowCount; i++) {
      const i3 = i * 3;
      if (st.blizzard > 0.02) {
        // Спиральный вихрь вокруг ёлки!
        const x = arr[i3], z = arr[i3 + 2];
        this.snowVel[i3] += (-z * 0.9) * st.blizzard * dt;
        this.snowVel[i3 + 2] += (x * 0.9) * st.blizzard * dt;
        this.snowVel[i3 + 1] -= 2.4 * dt;
      } else {
        // Возвращаемся к спокойному падению снега
        this.snowVel[i3] += ((windX + Math.sin(t * 0.8 + i) * 0.22) - this.snowVel[i3]) * dt * 1.5;
        this.snowVel[i3 + 1] += (-(0.65 + (i % 7) * 0.10) - this.snowVel[i3 + 1]) * dt * 1.6;
        this.snowVel[i3 + 2] += ((Math.cos(t * 0.7 + i) * 0.20) - this.snowVel[i3 + 2]) * dt * 1.5;
      }

      arr[i3] += this.snowVel[i3] * dt;
      arr[i3 + 1] += this.snowVel[i3 + 1] * dt;
      arr[i3 + 2] += this.snowVel[i3 + 2] * dt;

      if (arr[i3 + 1] < -0.2) {
        arr[i3] = (Math.random() - 0.5) * 18;
        arr[i3 + 1] = 10.5 + Math.random() * 1.5;
        arr[i3 + 2] = (Math.random() - 0.5) * 18;
      }
      if (arr[i3] > 9.5) arr[i3] = -9.5;
      if (arr[i3] < -9.5) arr[i3] = 9.5;
      if (arr[i3 + 2] > 9.5) arr[i3 + 2] = -9.5;
      if (arr[i3 + 2] < -9.5) arr[i3 + 2] = 9.5;
    }
    snowAttr.needsUpdate = true;

    // Ракеты 3D-фейерверков
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const rk = this.rockets[i];
      rk.progress += dt / rk.duration;
      if (rk.progress >= 1) {
        this.scene.remove(rk.spr);
        rk.spr.material.dispose();
        this._spawn3DBurst(rk.target, 68, rk.pal);
        this.fwLight.position.copy(rk.target);
        this.fwLight.color.setHex(rk.pal[0]);
        this.fwLight.intensity = 7.5;
        this.pulseBeat(0.55);
        if (this.onFireworkBurst) this.onFireworkBurst();
        this.rockets.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - rk.progress, 2.2);
      rk.spr.position.lerpVectors(rk.start, rk.target, ease);
    }

    if (this.fwLight.intensity > 0.05) {
      this.fwLight.intensity *= Math.pow(0.08, dt);
    } else {
      this.fwLight.intensity = 0;
    }

    // 3D-частицы салютов и искр
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.points);
        b.geo.dispose();
        b.mat.dispose();
        this.bursts.splice(i, 1);
        continue;
      }
      const pAttr = b.geo.attributes.position;
      const pa = pAttr.array;
      for (let k = 0; k < pa.length; k += 3) {
        b.vel[k + 1] -= 2.4 * dt;
        b.vel[k] *= 0.978;
        b.vel[k + 1] *= 0.978;
        b.vel[k + 2] *= 0.978;
        pa[k] += b.vel[k] * dt;
        pa[k + 1] += b.vel[k + 1] * dt;
        pa[k + 2] += b.vel[k + 2] * dt;
      }
      pAttr.needsUpdate = true;
      b.mat.opacity = Math.max(0, Math.min(1, (b.life / b.maxLife) * 1.4));
    }

    // 3D-падающие звёзды желаний
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const ss = this.shootingStars[i];
      ss.life -= dt;
      if (ss.life <= 0) {
        this.scene.remove(ss.head);
        ss.head.material.dispose();
        this.shootingStars.splice(i, 1);
        continue;
      }
      ss.head.position.addScaledVector(ss.vel, dt);
      ss.head.material.opacity = Math.min(1, (ss.life / ss.maxLife) * 1.8);
      ss.sparkAcc += dt;
      if (ss.sparkAcc > 0.08) {
        ss.sparkAcc = 0;
        this._spawn3DBurst(ss.head.position.clone(), 8, [0xfef08a, 0xffffff, 0x93c5fd]);
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    cancelAnimationFrame(this._raf);
    this._ro.disconnect();
    this.renderer.dispose();
  }
}
