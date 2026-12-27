import * as THREE from '../vendor/three.module.min.js';
import { buildFir, height, radius } from './fir.js';
import { OrnamentMounts, ballRadius } from './ornament-mounts.js?v=8';
import { garland, topper } from './lights.js?v=12';
import { keepsake, OrnamentMotion } from './ornament-motion.js?v=12';
import { Landscape } from './landscape.js?v=12';
import { Frost } from './frost.js?v=12';
import { Ignition } from './ignition.js?v=9';
import { StyleWave } from './style-wave.js?v=7';
import { Fireworks } from './fireworks.js?v=12';
import { Snowstorm } from './snowstorm.js?v=12';
import { WishStar } from './wish-star.js?v=6';
import { gifts } from './gifts.js?v=10';
import { GiftReveal } from './gift-reveal.js?v=6';

const TAU = Math.PI * 2;

// Идентификаторы палитр сохранены для старых ссылок. Праздничная зависит от места.
const PALETTES = {
  cozy: { colors: [0xf5c451, 0xd4942a, 0xfff1c9, 0xb91c1c, 0xfbbf24], tints: [0xff8d22, 0xffcd58, 0xff611e] },
  reel: { colors: [0x10b981, 0x34d399, 0xe2e8f0, 0xfde047, 0x059669], tints: [0x38f9ac, 0x8dffe2, 0x16ce91] },
  frost: { colors: [0x38bdf8, 0xbae6fd, 0x818cf8, 0xf8fafc, 0xc084fc], tints: [0x62ceff, 0x8d92ff, 0xbdefff] },
};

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

function makeStarRays() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.translate(256, 256);
  for (let i = 0; i < 16; i++) {
    const length = i % 2 ? 96 : i % 4 ? 172 : 254;
    const width = i % 2 ? 3 : 5;
    const beam = ctx.createLinearGradient(0, 0, length, 0);
    beam.addColorStop(0, '#ffffff');
    beam.addColorStop(.32, '#ffe498bb');
    beam.addColorStop(1, '#ffcd5f00');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -width);
    ctx.lineTo(length, 0);
    ctx.lineTo(0, width);
    ctx.fill();
    ctx.rotate(Math.PI / 8);
  }
  return new THREE.CanvasTexture(c);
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
    onFireworkSound,
    onGiftTap,
    onFortune,
    onGiftDismiss,
    onChime,
    onFinale,
    interactive = true,
    ignited = false,
    setting = 'lake',
    preset = 'festive',
  } = {}) {
    this.canvas = canvas;
    this.onStarTap = onStarTap || null;
    this.onOrnamentPlaced = onOrnamentPlaced || null;
    this.onGiftTap = onGiftTap;
    this.onGiftDismiss = onGiftDismiss;
    this.onChime = onChime;
    this.onFinale = onFinale;
    this.opened = new Set();
    this.beats = [];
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
      ignited,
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
    this.reveal = new GiftReveal(this.scene, this.glowTex, onFortune);
    this.topperNdc = new THREE.Vector3();
    this._buildSnowfall();
    this.storm = new Snowstorm(this.scene);
    this.wishStar = new WishStar(this.scene);
    this.ignition = new Ignition(this.treeGroup, this.starGroup.position.y, ignited);

    this.raycaster = new THREE.Raycaster();
    this.userBaubles = [];     // анимированные шарики, повешенные пользователем
    this.ornamentMotion = new OrnamentMotion(this);
    this.landscape = new Landscape(canvas.parentElement, this.warm);
    this.frost = new Frost(canvas, this.motion);
    this.fireworks = new Fireworks(this.scene, this.camera, canvas, onFireworkSound, (position, color) => {
      this.fwLight.position.copy(position);
      this.fwLight.color.setRGB(...color);
      this.fwLight.intensity = 12;
      this.pulseBeat(0.55);
    });
    this._onVisibilityChange = () => {
      if (document.hidden) {
        this.fireworks.clear();
        this.storm.stop();
        this.wishStar.stop();
        this.ignition.setLit(this.state.ignited);
        if (this.styleWave.active) this.styleWave.finish();
      }
    };
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    this.bursts = [];          // искры от игрушек, подарков и звёзд

    this._raf = 0;
    this._lastTime = performance.now();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(canvas);
    this.resize();
    if (interactive) this._bindPointer();
    this.styleWave = new StyleWave(this.treeGroup, this.baubles, this.lights, this.userBaubles, this.starGroup.position.y);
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
    this.rim = rim;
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
    this.lights = garland(random);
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
    this.starRays = new THREE.Sprite(this.starGlow.material.clone());
    this.starRays.material.map = makeStarRays();
    this.starRays.renderOrder = 4;
    this.starRays.raycast = () => {};
    this.starRays.position.z = .13;
    this.starGroup.add(this.star, this.starGlow, this.starRays);
    this.treeGroup.add(this.starGroup);
  }

  _ornaments(random) {
    this.festive = this.warm
      ? { colors: [0xe00929, 0xe8a346, 0x99001f, 0xffde90, 0xb5061a], tints: [0xffb65d] }
      : { colors: [0xd9f4ff, 0x0b779f, 0xecaf54, 0xe5edff, 0x134672], tints: [0xffd287] };
    this.mounts = new OrnamentMounts(this.needlesMesh);
    this.baubleGeo = new THREE.SphereGeometry(ballRadius, 24, 16);
    this.capGeo = new THREE.CylinderGeometry(0.024, 0.032, 0.042, 10);
    this.capMat = new THREE.MeshStandardMaterial({ color: 0xefba60, metalness: 0.8, roughness: 0.25 });
    const mount = this.mounts.place(new THREE.Vector3(0, 1.84, 1), 1.85);
    this.keepsake = keepsake(this, this.warm, mount);
    const lacquer = new THREE.MeshPhysicalMaterial({
      metalness: 0.68, roughness: 0.21, clearcoat: 1, clearcoatRoughness: 0.08,
    });
    const balls = new THREE.InstancedMesh(this.baubleGeo, lacquer, 142);
    const caps = new THREE.InstancedMesh(this.capGeo, this.capMat, balls.count);
    const obj = new THREE.Object3D();
    for (let i = 0; i < balls.count; i++) {
      const h = 0.036 + 0.886 * (1 - Math.sqrt((i + 1) / balls.count));
      const a = i * 2.39996 + random() * 0.14;
      const target = new THREE.Vector3(Math.cos(a), height(h) + .04 + random() * .04, Math.sin(a));
      const stretch = i % 7 === 0 ? 1.48 : 1;
      const mount = this.mounts.place(target, .38 + random() * .56, stretch);
      if (!mount) {
        balls.count = caps.count = i;
        break;
      }
      const { position, scale: size } = mount;
      obj.position.copy(position);
      obj.scale.setScalar(size);
      if (stretch > 1) obj.scale.set(size * 0.64, size * stretch, size * 0.64);
      obj.updateMatrix();
      balls.setMatrixAt(i, obj.matrix);
      obj.position.y += obj.scale.y * ballRadius;
      obj.scale.setScalar(size);
      obj.updateMatrix();
      caps.setMatrixAt(i, obj.matrix);
    }
    this.baubles = balls;
    this.caps = caps;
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
    const point = new THREE.Vector3(0, height(h), radius(h));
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
      if (this.reveal.gift) {
        this.onGiftDismiss?.();
        return;
      }
      this.state.dragging = true;
      this.wiping = this.frost.nearEdge(e.clientX, e.clientY);
      this.frost.touch(e.clientX, e.clientY, false);
      this.state.dragMoved = false;
      this.state.lastX = this.startX = e.clientX;
      this.state.lastY = this.startY = e.clientY;
      this.state.velY = 0;
      c.setPointerCapture(e.pointerId);
    });

    c.addEventListener('pointermove', (e) => {
      if (!this.reveal.gift) this.frost.touch(e.clientX, e.clientY, this.state.dragging);
      const rect = c.getBoundingClientRect();
      this.state.pointerNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.state.pointerNdcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (!this.state.dragging) return;
      const dx = e.clientX - this.state.lastX;
      const dy = e.clientY - this.state.lastY;
      if (Math.hypot(e.clientX - this.startX, e.clientY - this.startY) > 4) this.state.dragMoved = true;
      this.state.lastX = e.clientX;
      this.state.lastY = e.clientY;
      if (this.wiping) return;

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
      if (this.reveal.gift) return;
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
      this.launchShootingStar();
      return;
    }

    const [hit] = this.raycaster.intersectObject(this.needlesMesh, false);
    if (this.ornamentMotion.tap(hit?.distance ?? Infinity)) return;

    // 2. Клик по 3D-подаркам под ёлкой!
    const giftHits = this.raycaster.intersectObjects(this.giftBoxes, true);
    if (giftHits.length > 0) {
      let obj = giftHits[0].object;
      while (obj.parent && !obj.userData.isGift) obj = obj.parent;
      if (obj.userData.isGift) {
        this.openGift(obj);
        return;
      }
    }

    // Уточняем попадание по ближайшей свободной ветке.
    if (hit) {
      this._addUserBauble(this.treeGroup.worldToLocal(hit.point));
      return;
    }

    this.fireworks.launch((ndc.x + 1) / 2, (1 - ndc.y) / 2, this.motion.matches);
  }

  _addUserBauble(target) {
    const mount = this.mounts.place(target);
    if (!mount) return;
    const { position: localPos, scale, drop } = mount;
    const { active, previous, palette } = this.styleWave;
    const colors = (active ? previous : palette).colors;
    const hex = colors[this.state.userOrnaments % colors.length];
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
    cap.position.y = ballRadius;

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
    grp.scale.setScalar(scale);
    this.treeGroup.add(grp);
    this.userBaubles.push({
      grp, age: this.motion.matches ? 1 : 0, mat, halo, from: mat.color.clone(),
      scale, drop, anchorY: localPos.y + drop,
    });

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

  // Публичный API (полностью совместим с card-app.js!)
  applyPreset(key) {
    this.state.preset = Object.hasOwn(PALETTES, key) ? key : 'festive';
    const palette = PALETTES[this.state.preset] ?? this.festive;
    return this.styleWave.change(palette, this.motion.matches);
  }

  ignite(onLit) {
    this.state.ignited = true;
    this.onLit = onLit;
    return this.ignition.start(this.motion.matches);
  }

  setIgnitedImmediate(flag) {
    this.onLit = null;
    this.state.ignited = flag;
    this.ignition.setLit(flag);
  }

  pulseBeat(amount = 0.45) {
    this.state.beatPulse = Math.min(1.0, this.state.beatPulse + amount);
    const now = performance.now();
    if (!this.motion.matches && (!this.beats.length || now - this.beats[0] > 170)) {
      this.beats.unshift(now);
      this.beats.length = Math.min(3, this.beats.length);
    }
  }

  spawnSparkBurst() {
    const wp = new THREE.Vector3();
    this.starGroup.getWorldPosition(wp);
    this._spawn3DBurst(wp, 42, [0xfef08a, 0xfbbf24, 0xffffff, 0x93c5fd]);
  }

  launchFireworkSalvo(midnight = false) {
    this.fireworks.salvo(this.motion.matches, midnight);
  }

  openGift(gift) {
    if (!gift) {
      const point = new THREE.Vector3();
      const distance = box => box.getWorldPosition(point).distanceToSquared(this.camera.position);
      const remaining = this.giftBoxes.filter(box => !this.opened.has(box));
      gift = (remaining.length ? remaining : this.giftBoxes)
        .reduce((a, b) => distance(a) < distance(b) ? a : b);
    }
    const delay = this.reveal.open(gift, this.motion.matches);
    this.onGiftTap?.(delay);
  }

  triggerSnowGlobe() {
    return this.storm.start(this.motion.matches);
  }

  collectGift() {
    if (!this.reveal.gift || this.opened.has(this.reveal.gift)) return;
    this.opened.add(this.reveal.gift);
    this.pendingFinale = this.opened.size === this.giftBoxes.length;
  }

  launchShootingStar() {
    // После сильного приближения верхушка может оказаться за границей кадра.
    if (this.state.targetDist < 8.55) {
      this.state.targetDist = 8.55;
      if (this.motion.matches) this.state.camDist = 8.55;
    }
    const flight = this.wishStar.launch(this.motion.matches);
    this.onStarTap?.(flight);
    return flight;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    this.state.cssWidth = Math.floor(rect.width);
    this.state.cssHeight = Math.floor(rect.height);
    this.renderer.setSize(rect.width, rect.height, false);
    const { cssWidth: w, cssHeight: h } = this.state;
    const portrait = w / h < 1.05;
    // Кадр один для обложки, поздравления и свёрнутого текста.
    const offset = portrait ? .15 : .025;
    const mobileZoom = Math.min(.62, .76 - 100 / h);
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
    this.camera.updateMatrixWorld();
  }

  _updateLights(t) {
    const { level, star, flash, echo } = this.ignition;
    const uniforms = this.lights.material.uniforms;
    const fading = this.ignition.active && this.ignition.reduced;
    uniforms.fade.value = fading ? level : 0;
    uniforms.wave.value = fading ? 0 : level * 5;
    uniforms.echo.value = echo;
    uniforms.time.value = this.motion.matches ? 0 : t;
    const finale = this.storm.golden ? this.storm.shine : 0;
    uniforms.finale.value = finale;
    for (let i = 0; i < 3; i++) {
      uniforms.beats.value[i] = this.beats[i] === undefined ? -2 : (t-this.beats[i]/1000)*5.8;
    }
    this.lights.visible = level > 0 || this.styleWave.active || finale > 0;
    const shine = Math.max(this.storm.shine, this.wishStar.shine, this.styleWave.shine, flash);
    this.star.material.emissiveIntensity = star * .83 + shine * 2;
    this.star.scale.setScalar(1 + shine * .32);
    this.starGlow.scale.setScalar(1.6 + shine * .84);
    this.starRays.visible = shine > 0;
    this.starRays.material.opacity = shine;
    this.starRays.material.rotation = .785 + (this.storm.turn + this.wishStar.turn) * .5;
    this.starRays.scale.setScalar(1.28 + shine * .96);
    this.starGlow.material.opacity = Math.min(1, star * .97 + shine);
    this.treeLightLow.intensity = THREE.MathUtils.smoothstep(level, .04, .32) * (3 + this.state.beatPulse);
    this.treeLightMid.intensity = THREE.MathUtils.smoothstep(level, .32, .59) * 3;
    this.starLight.intensity = .48 * star + 1.8 * shine;
    this.snowPoints.visible = !this.motion.matches && !this.warm;
    this.snowMat.opacity = this.warm ? 0.35 : 0.73;
  }

  _loop(now) {
    this._raf = requestAnimationFrame((ts) => this._loop(ts));
    const dt = Math.min(0.05, (now - this._lastTime) / 1000);
    this._lastTime = now;
    const t = now / 1000;
    const st = this.state;
    const fire = this.landscape.draw(t, st.cssWidth, st.cssHeight, this.motion.matches);
    if (this.warm) this.rim.intensity = 1.2 + 3.6 * (fire ?? .66);
    this.frost.update(now, st.cssWidth, st.cssHeight);

    st.beatPulse = Math.max(0, st.beatPulse - dt * 2.1);
    this.ignition.update(now, this.lights.material.uniforms.scale.value);

    this._updateCamera(dt);
    const stormTurn = this.storm.update(now, this.lights.material.uniforms.scale.value);
    // Верхушка на оси вращения. Проекция учитывает и зум, и место под текст.
    this.starGroup.getWorldPosition(this.topperNdc).project(this.camera);
    const wishTurn = this.wishStar.update(now, this.canvas, this.topperNdc);
    const turn = this.storm.golden ? stormTurn : wishTurn ?? stormTurn;
    if (!st.dragging) {
      if (turn !== undefined) {
        st.rotY += turn;
      } else if (st.playing) {
        st.rotY += dt * st.speed * (st.ignited ? 1.0 : 0.35);
      }
      if (Math.abs(st.velY) > 0.0004) {
        st.rotY += st.velY;
        st.velY *= 0.94;
      }
    }

    this.treeGroup.rotation.y = st.rotY;
    this.ornamentMotion.update(now);
    this.starGroup.rotation.y = -st.rotY;
    this.styleWave.update(now, this.lights.material.uniforms.scale.value);
    this._updateLights(t);

    // Упругая анимация появления шариков, повешенных пользователем
    for (let i = 0; i < this.userBaubles.length; i++) {
      const ub = this.userBaubles[i];
      if (ub.age < 0.55) {
        ub.age += dt;
        const p = Math.min(1, ub.age / 0.42);
        const bounce = p < 0.65 ? (p / 0.65) * 1.18 : 1.18 - ((p - 0.65) / 0.35) * 0.18;
        ub.grp.scale.setScalar(ub.scale * bounce);
        ub.grp.position.y = ub.anchorY - ub.drop * bounce;
      }
      const lit = this.ignition.reduced && this.ignition.active ? this.ignition.level
        : THREE.MathUtils.smoothstep(this.ignition.level * 5 - ub.grp.position.y, 0, .4);
      ub.mat.emissiveIntensity = .22 * lit;
      ub.halo.material.opacity = lit * (.45 + .35 * Math.sin(t * 3.2 + i) + st.beatPulse * .25);
    }

    // Фоновый снег продолжает падать независимо от метели.
    const snowAttr = this.snowPoints.geometry.attributes.position;
    const arr = snowAttr.array;
    const windX = Math.sin(t * 0.35) * 0.25 + this.state.pointerNdcX * 0.45;
    for (let i = 0; i < this.snowCount; i++) {
      const i3 = i * 3;
      this.snowVel[i3] += ((windX + Math.sin(t * 0.8 + i) * 0.22) - this.snowVel[i3]) * dt * 1.5;
      this.snowVel[i3 + 1] += (-(0.65 + (i % 7) * 0.10) - this.snowVel[i3 + 1]) * dt * 1.6;
      this.snowVel[i3 + 2] += ((Math.cos(t * 0.7 + i) * 0.20) - this.snowVel[i3 + 2]) * dt * 1.5;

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

    this.fireworks.update(now);
    if (this.fwLight.intensity > 0.05) {
      this.fwLight.intensity *= Math.pow(0.08, dt);
    } else {
      this.fwLight.intensity = 0;
    }

    // Искры украшений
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

    this.renderer.render(this.scene, this.camera);
    this.reveal.render(this.renderer, this.camera, st, now);
    if (this.pendingFinale && !this.reveal.gift && !this.ignition.active && !document.hidden) {
      this.pendingFinale = false;
      this.storm.stop();
      this.storm.start(this.motion.matches, now, true);
      this.onFinale?.();
    }
    if (this.onLit && !this.ignition.active) {
      const done = this.onLit;
      this.onLit = null;
      done(this.topperNdc);
    }
  }

  destroy() {
    cancelAnimationFrame(this._raf);
    this._ro.disconnect();
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    this.fireworks.clear();
    this.storm.dispose();
    this.wishStar.dispose();
    this.ignition.dispose();
    this.reveal.dispose();
    this.styleWave.dispose();
    this.starRays.material.map.dispose();
    this.starRays.material.dispose();
    this.renderer.dispose();
  }
}
