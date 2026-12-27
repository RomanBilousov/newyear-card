import * as THREE from '../vendor/three.module.min.js';
import { buildFir, height, radius } from './fir.js';
import { garland, topper } from './lights.js';
import { gifts } from './gifts.js';

const TAU = Math.PI * 2;

// Идентификаторы палитр сохранены для старых ссылок. Праздничная зависит от места.
const PALETTES = {
  cozy: { colors: [0xf5c451, 0xd4942a, 0xfff1c9, 0xb91c1c, 0xfbbf24], tint: 0xffb84d },
  reel: { colors: [0x10b981, 0x34d399, 0xe2e8f0, 0xfde047, 0x059669], tint: 0x6ee7b7 },
  frost: { colors: [0x38bdf8, 0xbae6fd, 0x818cf8, 0xf8fafc, 0xc084fc], tint: 0x7dd3fc },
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

export class WinterScene {
  constructor(canvas, {
    onStarTap,
    onOrnamentPlaced,
    onFireworkBurst,
    onGiftTap,
    interactive = true,
    ignited = false,
    setting = 'lake',
    preset = 'festive',
  } = {}) {
    this.canvas = canvas;
    this.onStarTap = onStarTap || null;
    this.onOrnamentPlaced = onOrnamentPlaced || null;
    this.onFireworkBurst = onFireworkBurst || null;
    this.onGiftTap = onGiftTap || null;
    this.interactive = interactive;
    this.warm = setting === 'salon';
    this.motion = matchMedia('(prefers-reduced-motion: reduce)');

    this.state = {
      preset: 'festive',
      playing: true,
      speed: this.motion.matches ? 0 : 0.052,
      rotY: 0,
      camPolar: 1.51,       // угол наклона камеры (от вертикали)
      targetPolar: 1.51,
      camDist: 8.55,
      targetDist: 8.55,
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
    this._shadow(0, 0, 5.2, 0.92);
    this._buildTree();
    this._buildGifts();
    this._buildSnowfall();

    this.raycaster = new THREE.Raycaster();
    this.userBaubles = [];     // анимированные шарики, повешенные пользователем
    this.rockets = [];         // 3D-ракеты фейерверков
    this.bursts = [];          // сферические 3D-взрывы фейерверков и искр
    this.shootingStars = [];   // 3D-падающие звёзды

    this._raf = 0;
    this._lastTime = performance.now();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(canvas);
    this.resize();
    if (interactive) this._bindPointer();
    this.applyPreset(preset);
    this._loop(this._lastTime);
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(2, Math.max(1.5, window.devicePixelRatio)));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.scene.environmentIntensity = 2.5;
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
    const sky = new THREE.HemisphereLight(this.warm ? 0xffdbac : 0xe4f3ff, 0x0b1326, 1.65);
    const key = new THREE.DirectionalLight(this.warm ? 0xffcd90 : 0xffedcc, 2.65);
    key.position.set(5.5, 9.5, 6.5);
    const rim = new THREE.DirectionalLight(this.warm ? 0xffa552 : 0x8adfff, 3);
    rim.position.set(-6, 5, -5);
    this.scene.add(sky, key, rim);

    // Живые внутренние огни ёлки (разгораются при «Зажечь ёлку» и дышат под колокольчики)
    this.treeLightLow = new THREE.PointLight(0xffc66d, 0, 7.5, 1.7);
    this.treeLightLow.position.set(0.6, 1.25, 0.9);
    this.treeGroup.add(this.treeLightLow);

    this.treeLightMid = new THREE.PointLight(0xffb85c, 0, 7.0, 1.7);
    this.treeLightMid.position.set(-0.7, 2.55, 0.6);
    this.treeGroup.add(this.treeLightMid);

    this.starLight = new THREE.PointLight(0xffe484, 0, 6.0, 1.6);
    this.starLight.position.set(0, 4.55, 0);
    this.treeGroup.add(this.starLight);

    // Вспышка света от 3D-фейерверка
    this.fwLight = new THREE.PointLight(0xfef08a, 0, 16, 1.4);
    this.scene.add(this.fwLight);
  }

  _shadow(x, z, width, opacity) {
    const mat = new THREE.MeshBasicMaterial({
      map: this.glowTex, color: 0x01040b, transparent: true, opacity, depthWrite: false,
    });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width, width), mat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, 0, z);
    this.treeGroup.add(shadow);
  }

  _buildTree() {
    let seed = 2027;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    this.needlesMesh = buildFir(random, !this.warm);
    this.lights = garland(random, this.warm);
    this.treeGroup.add(this.needlesMesh, this.lights);
    this._ornaments(random);

    this.starGroup = new THREE.Group();
    this.starGroup.position.y = 4.46;
    this.star = topper();
    this.starGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.starFlareTex, transparent: true, blending: THREE.AdditiveBlending,
      depthWrite: false, toneMapped: false,
    }));
    this.starGlow.position.z = 0.12;
    this.starGlow.scale.setScalar(1.6);
    this.starGlow.raycast = () => {};
    this.starGroup.add(this.star, this.starGlow);
    this.treeGroup.add(this.starGroup);
  }

  _ornaments(random) {
    this.festiveColors = this.warm ? [0xe00929, 0xe8a346, 0x99001f, 0xffde90, 0xb5061a]
      : [0xd9f4ff, 0x0b779f, 0xecaf54, 0xe5edff, 0x134672];
    this.baubleGeo = new THREE.SphereGeometry(0.115, 24, 16);
    this.capGeo = new THREE.CylinderGeometry(0.024, 0.032, 0.042, 10);
    this.capMat = new THREE.MeshStandardMaterial({ color: 0xefba60, metalness: 0.8, roughness: 0.25 });
    const lacquer = new THREE.MeshPhysicalMaterial({
      metalness: 0.68, roughness: 0.21, clearcoat: 1, clearcoatRoughness: 0.08,
    });
    const balls = new THREE.InstancedMesh(this.baubleGeo, lacquer, 142);
    const caps = new THREE.InstancedMesh(this.capGeo, this.capMat, balls.count);
    const obj = new THREE.Object3D();
    for (let i = 0; i < balls.count; i++) {
      const h = 0.036 + 0.886 * (1 - Math.sqrt((i + 1) / balls.count));
      const a = i * 2.39996 + random() * 0.14;
      const r = radius(h) * (0.95 + random() * 0.105);
      const size = (0.38 + random() * 0.56) * (1 - 0.28 * h);
      obj.position.set(Math.cos(a) * r, height(h) + 0.06, Math.sin(a) * r);
      obj.scale.setScalar(size);
      if (i % 7 === 0) obj.scale.set(size * 0.64, size * 1.48, size * 0.64);
      obj.updateMatrix();
      balls.setMatrixAt(i, obj.matrix);
      obj.position.y += obj.scale.y * 0.116;
      obj.scale.setScalar(size);
      obj.updateMatrix();
      caps.setMatrixAt(i, obj.matrix);
    }
    this.baubles = balls;
    this.treeGroup.add(balls, caps);
  }

  _buildGifts() {
    this.giftBoxes = gifts(this.warm);
    for (const gift of this.giftBoxes) {
      this.treeGroup.add(gift);
      this._shadow(gift.position.x, gift.position.z, 1.24, 1);
    }
  }

  addOrnament() {
    const h = 0.22 + 0.52 * Math.random();
    const point = new THREE.Vector3(0, height(h), radius(h) + 0.11);
    this._addUserBauble(this.treeGroup.worldToLocal(point));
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
      size: this.warm ? 0.044 : 0.077,
      map: this.snowTex,
      color: this.warm ? 0xffcf79 : 0xe6f2ff,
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
      this.state.lastX = this.startX = e.clientX;
      this.state.lastY = this.startY = e.clientY;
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
      if (Math.hypot(e.clientX - this.startX, e.clientY - this.startY) > 4) this.state.dragMoved = true;
      this.state.lastX = e.clientX;
      this.state.lastY = e.clientY;

      this.state.rotY += dx * 0.0095;
      this.state.targetPolar = Math.max(1.18, Math.min(1.52, this.state.targetPolar - dy * 0.006));
      this.state.velY = this.motion.matches ? 0 : dx * 0.0075;
    });

    const onUp = (e) => {
      if (this.state.dragging && !this.state.dragMoved) {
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
    const hex = this.colors[this.state.userOrnaments % this.colors.length];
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
    const palette = Object.hasOwn(PALETTES, key) ? PALETTES[key] : null;
    this.state.preset = palette ? key : 'festive';
    this.colors = palette?.colors ?? this.festiveColors;
    const color = new THREE.Color();
    for (let i = 0; i < this.baubles.count; i++) {
      this.baubles.setColorAt(i, color.setHex(this.colors[i % this.colors.length]));
    }
    this.baubles.instanceColor.needsUpdate = true;
    this.lights.material.uniforms.tint.value.setHex(palette?.tint ?? (this.warm ? 0xffb65d : 0xffd287));
  }

  ignite() {
    this.state.ignited = true;
    if (this.motion.matches) { this.state.ignition = 1; return; }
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
    const narrow = this.camera.aspect < 0.65;
    const x = narrow ? 1.65 : 3.3;
    const spots = [
      new THREE.Vector3(-x, 4.3, -3.5),
      new THREE.Vector3(x, 4.5, -3.8),
      new THREE.Vector3(-x * 0.8, 3.1, -3.0),
      new THREE.Vector3(x * 0.8, 3.3, -3.2),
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
    this.snowPoints.visible = true;
    if (!this.motion.matches) this.state.velY = Math.sign(this.state.velY || 1) * 0.14;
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

  setReading(visible) {
    if (this.reading === visible) return;
    this.reading = visible;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    this.state.cssWidth = Math.floor(rect.width);
    this.state.cssHeight = Math.floor(rect.height);
    this.renderer.setSize(rect.width, rect.height, false);
    const { cssWidth: w, cssHeight: h } = this.state;
    const portrait = w / h < 1.05;
    const reading = portrait && this.reading;
    const offset = reading ? 0.15 : portrait ? 0.024 : 0.025;
    const mobileZoom = reading ? Math.min(0.62, 0.76 - 100 / h) : Math.min(0.74, 0.88 - 115 / h);
    // Сдвигаем оптическую ось. Координаты касаний и проекция остаются согласованы.
    this.camera.setViewOffset(w, h, portrait ? 0 : -w * 0.188, offset * h, w, h);
    this.camera.zoom = portrait ? Math.max(0.2, Math.min(mobileZoom, 1.66 * w / h)) : Math.min(0.98, w / h * 0.85);
    this.camera.updateProjectionMatrix();
    this.lights.material.uniforms.scale.value = this.renderer.domElement.height * 1.37 * this.camera.zoom;
  }

  _updateCamera(dt) {
    const st = this.state;
    st.camDist = THREE.MathUtils.damp(st.camDist, st.targetDist, 8, dt);
    st.camPolar = THREE.MathUtils.damp(st.camPolar, st.targetPolar, 8, dt);
    this.camera.position.set(0, 2.4 + Math.cos(st.camPolar) * st.camDist, Math.sin(st.camPolar) * st.camDist);
    this.camera.lookAt(0, 2.4, 0);
    this.starGroup.rotation.y = -st.rotY;
  }

  _updateLights(t) {
    const { ignition, beatPulse } = this.state;
    this.lights.material.uniforms.wave.value = this.state.ignited ? ignition * 5 : 5;
    this.lights.material.uniforms.intensity.value = this.state.ignited ? 1.25 : 0.72;
    this.lights.material.uniforms.time.value = this.motion.matches ? 0 : t;
    this.star.material.emissiveIntensity = 0.28 + ignition * 0.55;
    this.starGlow.material.opacity = 0.7 + ignition * 0.27;
    this.treeLightLow.intensity = 1 + ignition * 2 + beatPulse;
    this.treeLightMid.intensity = 1 + ignition * 2;
    this.starLight.intensity = 0.48;
    this.snowPoints.visible = !this.motion.matches || this.state.blizzard > 0;
    this.snowMat.opacity = this.state.blizzard > 0 ? 0.9 : this.warm ? 0.35 : 0.73;
  }

  _loop(now) {
    this._raf = requestAnimationFrame((ts) => this._loop(ts));
    const dt = Math.min(0.05, (now - this._lastTime) / 1000);
    this._lastTime = now;
    const t = now / 1000;
    const st = this.state;

    st.beatPulse = Math.max(0, st.beatPulse - dt * 2.1);
    st.blizzard = Math.max(0, st.blizzard - dt * 0.25);
    if (st.ignited && st.ignition < 1.0) {
      st.ignition = Math.min(1.0, st.ignition + dt * 0.58);
    }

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

    this._updateCamera(dt);
    this._updateLights(t);

    // Упругая анимация появления шариков, повешенных пользователем
    for (let i = 0; i < this.userBaubles.length; i++) {
      const ub = this.userBaubles[i];
      if (ub.age < 0.55) {
        ub.age += dt;
        const p = Math.min(1, ub.age / 0.42);
        const bounce = p < 0.65 ? (p / 0.65) * 1.18 : 1.18 - ((p - 0.65) / 0.35) * 0.18;
        ub.grp.scale.setScalar(bounce);
      }
      ub.halo.material.opacity = 0.45 + 0.35 * Math.sin(t * 3.2 + i) + st.beatPulse * 0.25;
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
