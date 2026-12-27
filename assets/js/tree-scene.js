/**
 * Интерактивная 3D ASCII-ёлка для праздничной открытки:
 * - 7 скульптурных ярусов с разветвлёнными лапами и глубоким AO
 * - волна зажигания снизу вверх при открытии
 * - тап по ветке -> вешает настоящий 3D-огонёк на эту точку ёлки (+ нота колокольчика по высоте)
 * - тап по пустому небу -> запускает ASCII-ракету салюта в точку клика
 * - тап по звезде -> перезвон и золотой фейерверк
 * - движение курсора/пальца -> лёгкий звёздный след и ветер в снежинках
 * - «снежный шар» (вьюга + раскрутка) и «падающая звезда» для желания
 */

const TAU = Math.PI * 2;
const RAMP = '.,:;^x+*v&Y8#$W@';

const TYPE_NEEDLE = 0;
const TYPE_SNOW = 1;
const TYPE_TINSEL = 2;
const TYPE_LIGHT = 3;
const TYPE_TRUNK = 4;
const TYPE_STAR = 5;
const TYPE_DRIFT = 6;

const BULB_THEMES = {
  multi: [[255, 224, 102], [255, 76, 108], [72, 214, 255], [255, 152, 66], [208, 128, 255]],
  gold:  [[255, 232, 138], [255, 198, 72], [255, 245, 190], [255, 174, 66], [255, 214, 105]],
  ice:   [[112, 226, 255], [186, 238, 255], [136, 168, 255], [220, 248, 255], [174, 142, 255]],
};

const FIREWORK_PALETTES = [
  ['#fef08a', '#fde047', '#fbbf24', '#ffffff'],
  ['#f472b6', '#fb7185', '#fef08a', '#ffffff'],
  ['#38bdf8', '#7dd3fc', '#c084fc', '#ffffff'],
  ['#4ade80', '#86efac', '#fde047', '#ffffff'],
];

export const SCENE_PRESETS = {
  festive: { lights: true,  tinsel: true,  snow: true, bulbTheme: 'multi', bloom: 1.05, speed: 0.42 },
  cozy:    { lights: true,  tinsel: true,  snow: true, bulbTheme: 'gold',  bloom: 1.25, speed: 0.28 },
  reel:    { lights: false, tinsel: false, snow: true, bulbTheme: 'multi', bloom: 0.92, speed: 0.52 },
  frost:   { lights: true,  tinsel: false, snow: true, bulbTheme: 'ice',   bloom: 1.32, speed: 0.46 },
};

export class AsciiTreeScene {
  constructor(canvas, {
    onStarTap,
    onOrnamentPlaced,
    onFireworkBurst,
    interactive = true,
    ignited = false,
    verticalBias = 0.46,
  } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.onStarTap = onStarTap || null;
    this.onOrnamentPlaced = onOrnamentPlaced || null;
    this.onFireworkBurst = onFireworkBurst || null;
    this.interactive = interactive;
    this.verticalBias = verticalBias;
    this.targetVerticalBias = verticalBias;

    this.charCanvas = document.createElement('canvas');
    this.charCtx = this.charCanvas.getContext('2d');
    this.glowSmall = document.createElement('canvas');
    this.glowSmallCtx = this.glowSmall.getContext('2d');
    this.glowWide = document.createElement('canvas');
    this.glowWideCtx = this.glowWide.getContext('2d');

    this.state = {
      preset: 'festive',
      bulbTheme: 'multi',
      lights: true,
      tinsel: true,
      snow: true,
      playing: true,
      speed: 0.42,
      bloom: 1.05,
      rotY: 1.28,
      rotX: 0.05,
      targetRotX: 0.05,
      zoom: 1.0,
      targetZoom: 1.0,
      dragging: false,
      dragMoved: false,
      lastX: 0,
      lastY: 0,
      velY: 0,
      beatPulse: 0,
      blizzard: 0,
      ignited,
      ignition: ignited ? 1.0 : 0.0,
      cssWidth: 640,
      cssHeight: 480,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
      starScreenX: 320,
      starScreenY: 80,
      userOrnaments: 0,
      // Последние параметры проекции (для точного обратного 3D-проецирования клика)
      projCellW: 5,
      projCellH: 8,
      projCx: 60,
      projCy: 30,
      projFov: 50,
      projCamDist: 3.78,
      pointerX: -999,
      pointerY: -999,
      pointerVx: 0,
      pointerVy: 0,
      trailAccum: 0,
    };

    this.palette = new Array(76);
    this._rebuildPalette();
    this._buildGeometry();

    this.gridCols = 0;
    this.gridRows = 0;
    this.zBuf = new Float32Array(0);
    this.chBuf = new Uint8Array(0);
    this.palBuf = new Uint8Array(0);
    this.buckets = Array.from({ length: this.palette.length }, () => []);
    this.lightCells = [];

    // Динамические эффекты: искры, ракеты салюта, звёздный след, падающие звёзды-желания
    this.sparks = [];
    this.rockets = [];
    this.trails = [];
    this.shootingStars = [];
    this.extraFlakes = [];

    this._raf = 0;
    this._lastTime = performance.now();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(canvas);
    this.resize();
    if (interactive) this._bindPointer();
    this._loop(this._lastTime);
  }

  _rebuildPalette() {
    let idx = 0;
    for (let i = 0; i < 24; i++) {
      const t = i / 23;
      this.palette[idx++] = `rgb(${Math.round(3 + 82 * Math.pow(t, 2.35))},${Math.round(34 + 221 * Math.pow(t, 0.84))},${Math.round(16 + 104 * Math.pow(t, 1.95))})`;
    }
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      this.palette[idx++] = `rgb(${Math.round(148 + 107 * t)},${Math.round(182 + 73 * t)},${Math.round(226 + 29 * t)})`;
    }
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      this.palette[idx++] = `rgb(${Math.round(168 + 87 * t)},${Math.round(118 + 124 * t)},${Math.round(24 + 146 * Math.pow(t, 1.6))})`;
    }
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      this.palette[idx++] = `rgb(${Math.round(58 + 88 * t)},${Math.round(36 + 56 * t)},${Math.round(22 + 32 * t)})`;
    }
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      this.palette[idx++] = `rgb(255,${Math.round(214 + 41 * t)},${Math.round(110 + 145 * t)})`;
    }
    const hues = BULB_THEMES[this.state.bulbTheme] || BULB_THEMES.multi;
    for (let h = 0; h < 5; h++) {
      for (let lv = 0; lv < 4; lv++) {
        const m = 0.56 + 0.16 * lv;
        this.palette[idx++] = `rgb(${Math.min(255, Math.round(hues[h][0] * m))},${Math.min(255, Math.round(hues[h][1] * m))},${Math.min(255, Math.round(hues[h][2] * m))})`;
      }
    }
  }

  _buildGeometry() {
    let seed = 20261227;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const randn = () => {
      let u = 0, v = 0;
      while (u === 0) u = rand(); while (v === 0) v = rand();
      return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(TAU * v);
    };

    const MAX_PTS = 45000;
    this.maxPts = MAX_PTS;
    this.px = new Float32Array(MAX_PTS);
    this.py = new Float32Array(MAX_PTS);
    this.pz = new Float32Array(MAX_PTS);
    this.pnx = new Float32Array(MAX_PTS);
    this.pny = new Float32Array(MAX_PTS);
    this.pnz = new Float32Array(MAX_PTS);
    this.pShade = new Float32Array(MAX_PTS);
    this.pFresh = new Float32Array(MAX_PTS);
    this.pPhase = new Float32Array(MAX_PTS);
    this.pFreq = new Float32Array(MAX_PTS);
    this.pType = new Uint8Array(MAX_PTS);
    this.pHue = new Uint8Array(MAX_PTS);
    this.ptCount = 0;

    this._pushPt = (x, y, z, nx, ny, nz, shade, fresh, type, hue = 0, freq = 0) => {
      if (this.ptCount >= MAX_PTS) return;
      const nlen = Math.hypot(nx, ny, nz) || 1;
      const i = this.ptCount++;
      this.px[i] = x; this.py[i] = y; this.pz[i] = z;
      this.pnx[i] = nx / nlen; this.pny[i] = ny / nlen; this.pnz[i] = nz / nlen;
      this.pShade[i] = shade; this.pFresh[i] = fresh; this.pType[i] = type; this.pHue[i] = hue;
      this.pPhase[i] = rand() * TAU; this.pFreq[i] = freq;
    };
    const pushPt = this._pushPt;

    const scallopedRadius = (h) => {
      const cone = 0.94 * Math.pow(Math.max(0, 1 - h * 0.94), 1.03) + 0.03;
      const phase = (h * 6.4) % 1.0;
      return cone * (0.72 + 0.34 * Math.pow(1 - phase, 0.70));
    };

    const addNeedleBranch = (ox, oy, oz, dirA, len, h, boughSeed, samples, thicknessScale, snowBoost) => {
      const cosA = Math.cos(dirA), sinA = Math.sin(dirA), perpX = -sinA, perpZ = cosA;
      for (let i = 0; i < samples; i++) {
        const s = Math.pow(rand(), 0.75), v = rand() * 2 - 1, thick = rand() * 2 - 1;
        const droop = -0.22 * len * (s * s) * (1 - 0.30 * h) + 0.075 * len * Math.pow(s, 3.0);
        const latWidth = (0.044 + 0.076 * (1 - h)) * thicknessScale * (0.42 + 0.58 * Math.sin(s * Math.PI * 0.85 + 0.2));
        const vertThick = (0.026 + 0.038 * (1 - h)) * thicknessScale * (0.55 + 0.45 * (1 - s * 0.4));
        const along = s * len;
        const x = ox + cosA * along + perpX * (v * latWidth);
        const z = oz + sinA * along + perpZ * (v * latWidth);
        const y = oy + droop + thick * vertThick;
        const nx = cosA * 0.42 + perpX * v * 0.34 + randn() * 0.14;
        const ny = 0.70 + 0.62 * thick + randn() * 0.12;
        const nz = sinA * 0.42 + perpZ * v * 0.34 + randn() * 0.14;
        const radial = Math.hypot(x, z);
        const maxR = Math.max(0.07, 0.94 * Math.pow(Math.max(0.02, 1 - h * 0.94), 1.03));
        const outRatio = Math.min(1.18, radial / maxR);
        const underShadow = thick > -0.15 ? 1.0 : (thick > -0.55 ? 0.48 : 0.24);
        const ao = (0.14 + 0.86 * Math.pow(Math.min(1, outRatio), 0.95)) * underShadow;
        const fresh = Math.min(1.0, (0.34 * s * s + 0.46 * Math.abs(v) * s + 0.30 * outRatio) * (0.72 + 0.45 * rand()));
        const snowWave = 0.5 + 0.5 * Math.sin(boughSeed * 2.7 + s * 4.2 + v * 1.2);
        const isSnow = thick > 0.24 && s > 0.22 && snowWave > 0.20 && rand() < (0.48 * snowBoost * Math.pow(s, 0.95) * Math.min(1.1, outRatio + 0.15));
        pushPt(x, y, z, nx, ny, nz, isSnow ? (0.76 + 0.24 * Math.min(1, outRatio)) : ao, fresh, isSnow ? TYPE_SNOW : TYPE_NEEDLE);
      }
    };

    for (let i = 0; i < 560; i++) {
      const t = rand(), y = -1.16 + t * 0.44, a = rand() * TAU, r = (0.115 - 0.025 * t) * (0.88 + 0.16 * rand());
      pushPt(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a), 0.15, Math.sin(a), 0.42 + 0.50 * t, 0, TYPE_TRUNK);
    }
    for (let i = 0; i < 420; i++) {
      const a = rand() * TAU, u = Math.sqrt(rand()), r = 0.10 + u * 0.88;
      const mound = 0.055 * Math.exp(-r * r * 3.4) + 0.010 * Math.sin(a * 3 + r * 4);
      pushPt(Math.cos(a) * r, -1.18 + mound + (rand() - 0.5) * 0.010, Math.sin(a) * r, 0, 1, 0, 0.30 + 0.35 * (1 - u * 0.65), 0, TYPE_DRIFT);
    }

    const majorTiers = 7;
    for (let k = 0; k < majorTiers; k++) {
      const h = k / (majorTiers - 0.35);
      const tierBaseY = -0.82 + h * 1.76;
      const skirtR = 0.96 * Math.pow(1 - h * 0.86, 1.01);
      const subLayers = [
        { yOff: 0.00, rMul: 1.04, bCount: Math.max(5, Math.round(12 - k * 0.95)), twist: k * 2.39996, snow: 0.92, thick: 1.08 },
        { yOff: 0.08 * (1 - h * 0.35), rMul: 0.80, bCount: Math.max(4, Math.round(9 - k * 0.75)), twist: k * 2.39996 + 0.45, snow: 0.68, thick: 0.92 },
      ];
      for (let sl = 0; sl < subLayers.length; sl++) {
        const cfg = subLayers[sl], oy = tierBaseY + cfg.yOff;
        for (let b = 0; b < cfg.bCount; b++) {
          const baseA = cfg.twist + (b / cfg.bCount) * TAU + (rand() - 0.5) * 0.20;
          const bLen = skirtR * cfg.rMul * (0.90 + 0.16 * rand());
          const bSeed = k * 31 + sl * 13 + b * 4.3;
          const mainSamples = Math.round((sl === 0 ? 84 : 58) * (1 - h * 0.38));
          addNeedleBranch(0, oy, 0, baseA, bLen, h, bSeed, mainSamples, cfg.thick, cfg.snow);
          const forkCount = (sl === 0 && h < 0.72) ? 3 : 2;
          for (let f = 0; f < forkCount; f++) {
            const fs = 0.26 + (f / forkCount) * 0.52, fAlong = fs * bLen;
            const fDroop = -0.22 * bLen * (fs * fs) * (1 - 0.30 * h) + 0.075 * bLen * Math.pow(fs, 3.0);
            const fx = Math.cos(baseA) * fAlong, fz = Math.sin(baseA) * fAlong, fy = oy + fDroop;
            const subLen = bLen * (0.46 - fs * 0.24);
            const subSamples = Math.round((sl === 0 ? 32 : 22) * (1 - h * 0.42));
            for (const side of [-1, 1]) {
              addNeedleBranch(fx, fy, fz, baseA + side * (0.56 + (rand() - 0.5) * 0.14), subLen, h, bSeed + f + side, subSamples, cfg.thick * 0.78, cfg.snow * 0.90);
            }
          }
        }
      }
    }

    for (let i = 0; i < 650; i++) {
      const u = rand(), y = 0.76 + u * 0.24, a = rand() * TAU, r = (1 - u) * 0.18 * (0.42 + 0.58 * Math.sqrt(rand()));
      const isSnow = u > 0.32 && rand() < 0.18;
      pushPt(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * 0.6, 0.75, Math.sin(a) * 0.6, isSnow ? 0.92 : (0.50 + 0.48 * (1 - r / 0.2)), 0.82, isSnow ? TYPE_SNOW : TYPE_NEEDLE);
    }
    for (let i = 0; i < 2600; i++) {
      const h = Math.pow(rand(), 0.88), a = rand() * TAU, r = scallopedRadius(h) * Math.sqrt(rand()) * 0.72;
      pushPt(Math.cos(a) * r, -0.84 + h * 1.78, Math.sin(a) * r, Math.cos(a) * 0.55, 0.30, Math.sin(a) * 0.55, 0.16 + 0.24 * rand(), 0.14, TYPE_NEEDLE);
    }

    const tinselN = 560;
    for (let i = 0; i < tinselN; i++) {
      const k = 0.04 + 0.88 * (i / (tinselN - 1)), a = TAU * 4.6 * k + 0.5;
      const swag = 0.055 * Math.abs(Math.sin(a * 2.5)) * (1 - 0.55 * k);
      const r = scallopedRadius(k) * 1.03 + 0.018 + (rand() - 0.5) * 0.011;
      pushPt(Math.cos(a) * r, -0.82 + k * 1.76 - swag + (rand() - 0.5) * 0.012, Math.sin(a) * r, Math.cos(a), 0.4, Math.sin(a), 0.94, 1.0, TYPE_TINSEL);
    }

    const lightN = 82;
    for (let i = 0; i < lightN; i++) {
      const k = 0.04 + 0.88 * (i / (lightN - 1)), a = TAU * 5.8 * k + 2.1;
      const swag = 0.042 * Math.abs(Math.sin(a * 2.5)) * (1 - 0.5 * k);
      const r = scallopedRadius(k) * (0.95 + 0.07 * Math.sin(i * 1.9)) + 0.028;
      pushPt(Math.cos(a) * r, -0.82 + k * 1.76 - swag, Math.sin(a) * r, Math.cos(a), 0.5, Math.sin(a), 1.0, 1.0, TYPE_LIGHT, i % 5, 2.0 + rand() * 2.8);
    }

    for (let plane = 0; plane < 2; plane++) {
      const cp = plane === 0 ? 1 : 0, sp = plane === 0 ? 0 : 1;
      for (let i = 0; i < 110; i++) {
        const arm = i % 5, armAngle = (arm / 5) * TAU + Math.PI / 2, tArm = rand();
        const d = (i < 20) ? rand() * 0.032 : 0.024 + tArm * 0.14;
        const perp = (rand() - 0.5) * (1 - tArm) * 0.024;
        const lxStar = (Math.cos(armAngle) * d - Math.sin(armAngle) * perp) * 1.15;
        const lyStar = Math.sin(armAngle) * d + Math.cos(armAngle) * perp;
        const lzStar = (rand() - 0.5) * 0.018;
        pushPt(lxStar * cp - lzStar * sp, 1.07 + lyStar, lxStar * sp + lzStar * cp, 0, 0.4, 1, 1.0, 1.0, TYPE_STAR);
      }
    }

    this.bgStars = Array.from({ length: 150 }, () => ({
      u: rand(), v: rand() * 0.90,
      ch: rand() < 0.22 ? '+' : (rand() < 0.52 ? '*' : '.'),
      phase: rand() * TAU, speed: 0.7 + rand() * 2.1, bright: 0.30 + rand() * 0.70,
    }));
    this.skyCols = Array.from({ length: 68 }, (_, i) => ({
      u: (i + 0.5) / 68, h: 0.22 + 0.38 * Math.pow(Math.sin(i * 0.34), 2) + rand() * 0.14,
    }));
    this.flakes = Array.from({ length: 115 }, () => {
      const layer = rand();
      return {
        u: rand(), v: rand(), layer,
        vy: 0.016 + layer * 0.048,
        vx: (rand() - 0.5) * 0.009,
        wx: 0, wy: 0,
        ch: layer > 0.78 ? '*' : (layer > 0.42 ? '+' : '.'),
        phase: rand() * TAU,
      };
    });
  }

  _tryPlaceOrnamentAt(sx, sy) {
    const st = this.state;
    const gx0 = Math.round(sx / st.projCellW);
    const gy0 = Math.round(sy / st.projCellH);
    let bestZ = -1e8;
    let bestGx = gx0;
    let bestGy = gy0;

    // Ищем ближайшую видимую точку ёлки в окрестности 3x3 клеток
    for (let dy = -2; dy <= 2; dy++) {
      const gy = gy0 + dy;
      if (gy < 0 || gy >= this.gridRows) continue;
      for (let dx = -2; dx <= 2; dx++) {
        const gx = gx0 + dx;
        if (gx < 0 || gx >= this.gridCols) continue;
        const z = this.zBuf[gy * this.gridCols + gx];
        if (z > bestZ) {
          bestZ = z;
          bestGx = gx;
          bestGy = gy;
        }
      }
    }
    if (bestZ <= -1e7) return false;

    // Обратная 3D-проекция: экранная точка + глубина -> мировые координаты (x, y, z) на ветке!
    const rz = bestZ;
    const depth = st.projCamDist - rz;
    const rx = ((bestGx - st.projCx) / 1.56) * (depth / st.projFov);
    const ry = (st.projCy - bestGy) * (depth / st.projFov);

    const cosX = Math.cos(st.rotX), sinX = Math.sin(st.rotX);
    const cosY = Math.cos(st.rotY), sinY = Math.sin(st.rotY);

    const y = ry * cosX + rz * sinX;
    const rz1 = -ry * sinX + rz * cosX;
    const x = rx * cosY - rz1 * sinY;
    const z = rx * sinY + rz1 * cosY;

    // Выносим шарик чуть-чуть наружу от хвои, чтобы он красиво сиял и не тонул в ветке
    const hue = st.userOrnaments % 5;
    if (st.userOrnaments < 120) {
      // Основной огонёк + крошечный соседний блик для объёмности шарика
      this._pushPt(x * 1.05, y, z * 1.05, x, 0.5, z, 1.0, 1.0, TYPE_LIGHT, hue, 2.4 + Math.random() * 2.4);
      this._pushPt(x * 1.05 + 0.015, y + 0.012, z * 1.05, x, 0.5, z, 1.0, 1.0, TYPE_LIGHT, hue, 2.4 + Math.random() * 2.4);
    }
    st.lights = true;
    st.userOrnaments += 1;

    const normHeight = Math.max(0, Math.min(1, (y + 1.05) / 2.05));
    const hues = BULB_THEMES[st.bulbTheme] || BULB_THEMES.multi;
    const rgb = hues[hue];
    this.spawnSparkBurst(sx, sy, 22, [`rgb(${rgb[0]},${rgb[1]},${rgb[2]})`, '#fef08a', '#ffffff']);
    this.pulseBeat(0.55);
    if (this.onOrnamentPlaced) this.onOrnamentPlaced(st.userOrnaments, normHeight);
    return true;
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
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      if (this.state.pointerX > -500) {
        this.state.pointerVx = px - this.state.pointerX;
        this.state.pointerVy = py - this.state.pointerY;
        const speed = Math.hypot(this.state.pointerVx, this.state.pointerVy);
        if (this.state.ignited && !this.state.dragging && speed > 3) {
          this.state.trailAccum += speed;
          if (this.state.trailAccum > 18) {
            this.state.trailAccum = 0;
            const chars = ['✦', '*', '+', '·'];
            const cols = ['#fef08a', '#93c5fd', '#86efac', '#ffffff'];
            this.trails.push({
              x: px + (Math.random() - 0.5) * 6,
              y: py + (Math.random() - 0.5) * 6,
              vx: this.state.pointerVx * 0.12 + (Math.random() - 0.5) * 14,
              vy: this.state.pointerVy * 0.12 - 10,
              life: 0.55 + Math.random() * 0.35,
              maxLife: 0.9,
              ch: chars[Math.floor(Math.random() * chars.length)],
              col: cols[Math.floor(Math.random() * cols.length)],
            });
          }
        }
      }
      this.state.pointerX = px;
      this.state.pointerY = py;

      if (!this.state.dragging) return;
      const dx = e.clientX - this.state.lastX;
      const dy = e.clientY - this.state.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 4) this.state.dragMoved = true;
      this.state.lastX = e.clientX;
      this.state.lastY = e.clientY;
      this.state.rotY += dx * 0.011;
      this.state.targetRotX = Math.max(-0.40, Math.min(0.40, this.state.targetRotX + dy * 0.007));
      this.state.rotX = this.state.targetRotX;
      this.state.velY = dx * 0.008;
    });

    c.addEventListener('pointerleave', () => {
      this.state.pointerX = -999;
      this.state.pointerY = -999;
    });

    const end = (e) => {
      if (this.state.dragging && !this.state.dragMoved && this.state.ignited) {
        const rect = c.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const distStar = Math.hypot(px - this.state.starScreenX, py - this.state.starScreenY);
        if (distStar < 56) {
          this.spawnSparkBurst(this.state.starScreenX, this.state.starScreenY, 44);
          this.launchShootingStar('');
          if (this.onStarTap) this.onStarTap();
        } else if (!this._tryPlaceOrnamentAt(px, py)) {
          // Клик по пустому небу -> запускаем ASCII-салют прямо в точку тапа!
          this.launchFirework(px, py);
        }
      }
      this.state.dragging = false;
    };

    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', () => { this.state.dragging = false; });
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.state.targetZoom = Math.max(0.75, Math.min(1.55, this.state.targetZoom - e.deltaY * 0.001));
    }, { passive: false });
  }

  applyPreset(key) {
    const p = SCENE_PRESETS[key] || SCENE_PRESETS.festive;
    this.state.preset = key;
    this.state.lights = p.lights;
    this.state.tinsel = p.tinsel;
    this.state.snow = p.snow;
    this.state.bulbTheme = p.bulbTheme;
    this.state.bloom = p.bloom;
    this.state.speed = p.speed;
    this._rebuildPalette();
  }

  setVerticalBias(bias) {
    this.targetVerticalBias = bias;
  }

  ignite() {
    this.state.ignited = true;
    this.spawnSparkBurst(this.state.starScreenX, this.state.starScreenY, 48);
  }

  setIgnitedImmediate(flag) {
    this.state.ignited = flag;
    this.state.ignition = flag ? 1.0 : 0.0;
  }

  pulseBeat(amount = 0.45) {
    this.state.beatPulse = Math.min(1.0, this.state.beatPulse + amount);
  }

  /** Запуск одиночной ракеты ASCII-фейерверка к (tx, ty) */
  launchFirework(tx, ty) {
    const w = this.state.cssWidth;
    const h = this.state.cssHeight;
    const targetX = typeof tx === 'number' ? tx : w * (0.16 + Math.random() * 0.68);
    const targetY = typeof ty === 'number' ? ty : h * (0.14 + Math.random() * 0.34);
    const pal = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
    this.rockets.push({
      x: targetX + (Math.random() - 0.5) * 90,
      y: h + 10,
      tx: targetX,
      ty: targetY,
      progress: 0,
      duration: 0.48 + Math.random() * 0.22,
      startX: targetX + (Math.random() - 0.5) * 90,
      startY: h + 10,
      pal,
    });
  }

  /** Праздничный залп из 4 фейерверков по бокам от ёлки */
  launchFireworkSalvo() {
    const w = this.state.cssWidth;
    const h = this.state.cssHeight;
    const spots = [
      [w * 0.20, h * 0.22],
      [w * 0.80, h * 0.20],
      [w * 0.28, h * 0.36],
      [w * 0.74, h * 0.34],
    ];
    spots.forEach(([sx, sy], idx) => {
      setTimeout(() => this.launchFirework(sx + (Math.random() - 0.5) * 40, sy + (Math.random() - 0.5) * 30), idx * 240);
    });
  }

  /** Эффект «Снежного шара»: вихрь из 180 дополнительных снежинок + весёлая раскрутка ёлки */
  triggerSnowGlobe() {
    this.state.snow = true;
    this.state.blizzard = 1.0;
    this.state.velY = (this.state.velY >= 0 ? 1 : -1) * 0.14;
    this.pulseBeat(0.8);
    const w = this.state.cssWidth, h = this.state.cssHeight;
    for (let i = 0; i < 160; i++) {
      this.extraFlakes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 260 + 90,
        vy: -80 - Math.random() * 140,
        life: 3.2 + Math.random() * 2.2,
        maxLife: 5.4,
        ch: Math.random() < 0.35 ? '*' : (Math.random() < 0.7 ? '+' : '·'),
      });
    }
  }

  /** Падающая звезда желания через звёздное небо */
  launchShootingStar(wishText = '') {
    const w = this.state.cssWidth, h = this.state.cssHeight;
    const leftToRight = Math.random() > 0.3;
    this.shootingStars.push({
      x: leftToRight ? w * 0.08 : w * 0.92,
      y: h * (0.26 + Math.random() * 0.10),
      vx: (leftToRight ? 1 : -1) * (w * 0.36),
      vy: -h * 0.06,
      life: 2.5,
      maxLife: 2.5,
      text: wishText ? wishText.slice(0, 42) : '',
      tail: [],
    });
    this.spawnSparkBurst(this.state.starScreenX, this.state.starScreenY, 46, ['#fef08a', '#fde047', '#ffffff', '#93c5fd']);
    this.pulseBeat(0.95);
  }

  spawnSparkBurst(x = this.state.starScreenX, y = this.state.starScreenY, count = 34, customColors = null) {
    const chars = ['*', '+', '$', '✦', '·', '@'];
    const colors = customColors || ['#fef08a', '#fde047', '#93c5fd', '#86efac', '#ffffff', '#f9a8d4'];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + (Math.random() - 0.5) * 0.25;
      const spd = 45 + Math.random() * 175;
      this.sparks.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 24,
        life: 0.8 + Math.random() * 0.85,
        maxLife: 1.65,
        ch: chars[i % chars.length],
        col: colors[i % colors.length],
      });
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    this.state.cssWidth = Math.floor(rect.width);
    this.state.cssHeight = Math.floor(rect.height);
    this.state.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.state.cssWidth * this.state.dpr);
    this.canvas.height = Math.floor(this.state.cssHeight * this.state.dpr);
    this.charCanvas.width = this.canvas.width;
    this.charCanvas.height = this.canvas.height;
    this.glowSmall.width = Math.max(140, Math.floor(this.state.cssWidth * 0.5));
    this.glowSmall.height = Math.max(100, Math.floor(this.state.cssHeight * 0.5));
    this.glowWide.width = Math.max(76, Math.floor(this.state.cssWidth * 0.22));
    this.glowWide.height = Math.max(56, Math.floor(this.state.cssHeight * 0.22));
  }

  _ensureBuffers(cols, rows) {
    const size = cols * rows;
    if (cols === this.gridCols && rows === this.gridRows) return;
    this.gridCols = cols;
    this.gridRows = rows;
    this.zBuf = new Float32Array(size);
    this.chBuf = new Uint8Array(size);
    this.palBuf = new Uint8Array(size);
  }

  _loop(now) {
    this._raf = requestAnimationFrame((ts) => this._loop(ts));
    const dt = Math.min(0.05, (now - this._lastTime) / 1000);
    this._lastTime = now;
    const t = now / 1000;
    const st = this.state;

    st.beatPulse = Math.max(0, st.beatPulse - dt * 2.1);
    st.blizzard = Math.max(0, st.blizzard - dt * 0.24);
    st.pointerVx *= 0.85;
    st.pointerVy *= 0.85;
    this.verticalBias += (this.targetVerticalBias - this.verticalBias) * Math.min(1, dt * 6);
    if (st.ignited && st.ignition < 1.0) {
      st.ignition = Math.min(1.0, st.ignition + dt * 0.62);
    }

    st.zoom += (st.targetZoom - st.zoom) * Math.min(1, dt * 8);
    if (!st.dragging) {
      st.rotX += (st.targetRotX - st.rotX) * Math.min(1, dt * 8);
      if (st.playing) {
        const spinFactor = st.ignited ? 1.0 : 0.32;
        st.rotY += dt * st.speed * spinFactor;
      }
      if (Math.abs(st.velY) > 0.0004) { st.rotY += st.velY; st.velY *= 0.94; }
    }

    const w = st.cssWidth, h = st.cssHeight, dpr = st.dpr;
    if (w < 10 || h < 10) return;

    const fontSize = Math.max(6.8, Math.min(9.6, Math.min(w, h) * 0.0185));
    const cellW = fontSize * 0.61;
    const cellH = fontSize * 0.96;
    const cols = Math.max(42, Math.floor(w / cellW));
    const rows = Math.max(28, Math.floor(h / cellH));
    this._ensureBuffers(cols, rows);

    const ctx = this.ctx;
    this.zBuf.fill(-1e9);
    this.chBuf.fill(0);
    this.lightCells.length = 0;

    // 1. Ночное звёздное небо + ветер в снежинках
    ctx.save();
    ctx.scale(dpr, dpr);
    const grad = ctx.createRadialGradient(w * 0.5, h * this.verticalBias, 24, w * 0.5, h * 0.5, Math.max(w, h) * 0.82);
    grad.addColorStop(0, st.ignited ? '#11204a' : '#0b1430');
    grad.addColorStop(0.55, '#091026');
    grad.addColorStop(1, '#040712');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
    ctx.textBaseline = 'top';

    ctx.fillStyle = `rgba(98, 138, 210, ${(0.08 + 0.06 * st.ignition).toFixed(2)})`;
    for (let i = 0; i < this.skyCols.length; i++) {
      const sc = this.skyCols[i], x = Math.floor(sc.u * w);
      const startRow = Math.floor((1 - sc.h) * rows);
      for (let r = startRow; r < rows; r++) ctx.fillText(((r + i) % 3 === 0) ? ':' : '.', x, r * cellH);
    }

    for (let i = 0; i < this.bgStars.length; i++) {
      const s = this.bgStars[i];
      const pulse = 0.22 + 0.78 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      const alpha = Math.min(1, pulse * s.bright * (0.55 + 0.35 * st.ignition) + st.beatPulse * 0.16);
      ctx.fillStyle = `rgba(214, 232, 255, ${alpha.toFixed(2)})`;
      ctx.fillText(s.ch, s.u * w, s.v * h);
    }

    if (st.snow) {
      const windBoost = st.blizzard * 0.22;
      for (let i = 0; i < this.flakes.length; i++) {
        const fl = this.flakes[i];
        // Живой ветер от курсора
        if (st.pointerX > -500) {
          const fx = fl.u * w, fy = fl.v * h;
          const dx = fx - st.pointerX, dy = fy - st.pointerY;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < 9000) {
            const pull = (1 - dist2 / 9000) * 0.0025;
            fl.wx += (st.pointerVx * 0.04 + (dx > 0 ? 1 : -1) * 0.8) * pull;
            fl.wy += (st.pointerVy * 0.04) * pull;
          }
        }
        fl.wx *= 0.94;
        fl.wy *= 0.94;
        fl.v = (fl.v + (fl.vy * (1 + st.blizzard * 1.4) + fl.wy) * dt + 1) % 1;
        fl.u = (fl.u + (fl.vx + windBoost + fl.wx + Math.sin(t * 0.9 + fl.phase) * 0.009) * dt + 1) % 1;
        if (fl.layer <= 0.65) {
          ctx.fillStyle = `rgba(205, 228, 255, ${(0.22 + fl.layer * 0.45).toFixed(2)})`;
          ctx.fillText(fl.ch, fl.u * w, fl.v * h);
        }
      }
    }
    ctx.restore();

    // 2. Проекция 3D-ёлки
    const cosY = Math.cos(st.rotY), sinY = Math.sin(st.rotY);
    const cosX = Math.cos(st.rotX), sinX = Math.sin(st.rotX);
    const lx = 0.48, ly = 0.70, lz = 0.53;
    const camDist = 3.78 / st.zoom;
    const fov = Math.min(cols * 0.64, rows * 0.98);
    const cx = cols * 0.5;
    const cy = rows * this.verticalBias;
    const beat = st.beatPulse;
    const rampMax = RAMP.length - 1;

    st.projCellW = cellW;
    st.projCellH = cellH;
    st.projCx = cx;
    st.projCy = cy;
    st.projFov = fov;
    st.projCamDist = camDist;

    const starRy = 1.12 * cosX;
    const starRz = 1.12 * sinX;
    const starInv = fov / (camDist - starRz);
    st.starScreenX = cx * cellW;
    st.starScreenY = (cy - starRy * starInv) * cellH;

    const waveY = -1.35 + st.ignition * 2.75;

    for (let i = 0; i < this.ptCount; i++) {
      const tp = this.pType[i];
      if ((tp === TYPE_SNOW || tp === TYPE_DRIFT) && !st.snow) continue;
      if (tp === TYPE_TINSEL && (!st.tinsel || !st.ignited)) continue;
      if (tp === TYPE_LIGHT && (!st.lights || !st.ignited)) continue;

      const x = this.px[i], y = this.py[i], z = this.pz[i];
      const litFactor = st.ignited ? Math.max(0, Math.min(1, (waveY - y) * 2.2)) : 0;
      if ((tp === TYPE_LIGHT || tp === TYPE_TINSEL || tp === TYPE_STAR) && st.ignited && litFactor < 0.08) continue;

      const rx = x * cosY + z * sinY;
      const rz1 = -x * sinY + z * cosY;
      const ry = y * cosX - rz1 * sinX;
      const rz = y * sinX + rz1 * cosX;

      const depth = camDist - rz;
      if (depth <= 0.45) continue;

      const invD = fov / depth;
      const gx = (cx + rx * invD * 1.56) | 0;
      const gy = (cy - ry * invD) | 0;
      if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) continue;

      const idx = gy * cols + gx;
      const zKey = rz + (tp === TYPE_LIGHT ? 0.11 : (tp === TYPE_STAR ? 0.09 : (tp === TYPE_TINSEL ? 0.04 : 0)));
      if (zKey <= this.zBuf[idx]) continue;
      this.zBuf[idx] = zKey;

      const rnx = this.pnx[i] * cosY + this.pnz[i] * sinY;
      const rnz1 = -this.pnx[i] * sinY + this.pnz[i] * cosY;
      const rny = this.pny[i] * cosX - rnz1 * sinX;
      const rnz = this.pny[i] * sinX + rnz1 * cosX;
      const ndotl = Math.max(0, rnx * lx + rny * ly + rnz * lz);
      const rim = Math.pow(1 - Math.abs(rnz), 2.2) * 0.22;
      const dim = 0.28 + 0.72 * litFactor;
      const lum = Math.min(1, (0.20 + 0.72 * ndotl + rim) * this.pShade[i] * dim);

      let chCode, palIdx;
      if (tp === TYPE_NEEDLE) {
        chCode = RAMP.charCodeAt(Math.min(rampMax, Math.floor(lum * rampMax)));
        palIdx = Math.min(23, Math.floor(Math.min(1, (lum * 0.65 + this.pFresh[i] * 0.45 * dim)) * 23.99));
      } else if (tp === TYPE_SNOW || tp === TYPE_DRIFT) {
        chCode = RAMP.charCodeAt(Math.max(2, Math.min(rampMax, Math.floor((0.30 + 0.70 * lum) * rampMax))));
        palIdx = 24 + Math.min(7, Math.floor(lum * 7.99));
      } else if (tp === TYPE_TINSEL) {
        const glint = Math.min(1, (0.48 + 0.44 * Math.sin(t * 3.1 + this.pPhase[i]) + beat * 0.22) * litFactor);
        chCode = glint > 0.80 ? 36 : (glint > 0.58 ? 87 : 42);
        palIdx = 32 + Math.min(7, Math.floor(glint * 7.99));
      } else if (tp === TYPE_TRUNK) {
        chCode = RAMP.charCodeAt(Math.max(2, Math.min(13, Math.floor(lum * 13))));
        palIdx = 40 + Math.min(7, Math.floor(lum * 7.99));
      } else if (tp === TYPE_STAR) {
        const shimmer = Math.min(1, (0.52 + 0.32 * Math.sin(t * 4.4 + this.pPhase[i]) + beat * 0.38) * (st.ignited ? litFactor : 0.42));
        chCode = shimmer > 0.80 ? 64 : (shimmer > 0.58 ? 36 : 42);
        palIdx = 48 + Math.min(7, Math.floor(shimmer * 7.99));
      } else {
        const twinkle = Math.min(1, (0.48 + 0.42 * Math.sin(t * this.pFreq[i] + this.pPhase[i]) + beat * 0.38) * litFactor);
        chCode = twinkle > 0.72 ? 64 : (twinkle > 0.44 ? 42 : 111);
        palIdx = 56 + this.pHue[i] * 4 + Math.min(3, Math.floor(twinkle * 3.99));
        if (twinkle > 0.48) this.lightCells.push(gx, gy, this.pHue[i], twinkle);
      }

      this.chBuf[idx] = chCode;
      this.palBuf[idx] = palIdx;
    }

    for (let p = 0; p < this.palette.length; p++) this.buckets[p].length = 0;
    for (let gy = 0; gy < rows; gy++) {
      const rowOff = gy * cols;
      for (let gx = 0; gx < cols; gx++) {
        const idx = rowOff + gx, c = this.chBuf[idx];
        if (c !== 0) this.buckets[this.palBuf[idx]].push(gx, gy, c);
      }
    }

    const charCtx = this.charCtx;
    charCtx.setTransform(1, 0, 0, 1, 0, 0);
    charCtx.clearRect(0, 0, this.charCanvas.width, this.charCanvas.height);
    charCtx.scale(dpr, dpr);
    charCtx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
    charCtx.textBaseline = 'top';

    for (let p = 0; p < this.palette.length; p++) {
      const arr = this.buckets[p];
      if (arr.length === 0) continue;
      charCtx.fillStyle = this.palette[p];
      for (let k = 0; k < arr.length; k += 3) {
        charCtx.fillText(String.fromCharCode(arr[k + 2]), arr[k] * cellW, arr[k + 1] * cellH);
      }
    }

    const activeHues = BULB_THEMES[st.bulbTheme] || BULB_THEMES.multi;
    if (st.lights && this.lightCells.length > 0 && st.bloom > 0.05) {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.lightCells.length; i += 4) {
        const lxPos = (this.lightCells[i] + 0.5) * cellW;
        const lyPos = (this.lightCells[i + 1] + 0.5) * cellH;
        const hue = activeHues[this.lightCells[i + 2]], tw = this.lightCells[i + 3];
        const rad = (7 + tw * 6 + beat * 4.5) * Math.min(1.4, 0.5 + st.bloom * 0.5);
        const rg = ctx.createRadialGradient(lxPos, lyPos, 0.5, lxPos, lyPos, rad);
        rg.addColorStop(0, `rgba(${hue[0]},${hue[1]},${hue[2]},${(0.27 * tw * Math.min(1.3, st.bloom)).toFixed(2)})`);
        rg.addColorStop(1, `rgba(${hue[0]},${hue[1]},${hue[2]},0)`);
        ctx.fillStyle = rg;
        ctx.fillRect(lxPos - rad, lyPos - rad, rad * 2, rad * 2);
      }
      ctx.restore();
    }

    const effBloom = st.bloom * (0.35 + 0.65 * st.ignition);
    if (effBloom > 0.02) {
      this.glowSmallCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.glowSmallCtx.clearRect(0, 0, this.glowSmall.width, this.glowSmall.height);
      this.glowSmallCtx.filter = 'blur(2.5px)';
      this.glowSmallCtx.drawImage(this.charCanvas, 0, 0, this.glowSmall.width, this.glowSmall.height);
      this.glowSmallCtx.filter = 'none';

      this.glowWideCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.glowWideCtx.clearRect(0, 0, this.glowWide.width, this.glowWide.height);
      this.glowWideCtx.filter = 'blur(6px)';
      this.glowWideCtx.drawImage(this.glowSmall, 0, 0, this.glowWide.width, this.glowWide.height);
      this.glowWideCtx.filter = 'none';

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, (0.50 + beat * 0.24) * effBloom);
      ctx.drawImage(this.glowSmall, 0, 0, this.canvas.width, this.canvas.height);
      ctx.globalAlpha = Math.min(1, (0.32 + beat * 0.24) * effBloom);
      ctx.drawImage(this.glowWide, 0, 0, this.canvas.width, this.canvas.height);
      ctx.restore();
    }

    ctx.drawImage(this.charCanvas, 0, 0);

    // 3. Передний план: снег, вьюга «снежного шара», ракеты, салюты, звёздный след и падающие звёзды
    ctx.save();
    ctx.scale(dpr, dpr);

    if (st.snow) {
      ctx.font = `${fontSize + 1.5}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.textBaseline = 'top';
      for (let i = 0; i < this.flakes.length; i++) {
        const fl = this.flakes[i];
        if (fl.layer > 0.65) {
          ctx.fillStyle = `rgba(232, 244, 255, ${(0.52 + (fl.layer - 0.65) * 1.1).toFixed(2)})`;
          ctx.fillText(fl.ch, fl.u * w, fl.v * h);
        }
      }
    }

    // Вихревые снежинки «Снежного шара»
    if (this.extraFlakes.length > 0) {
      ctx.font = `600 ${fontSize + 2.5}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.textBaseline = 'middle';
      for (let i = this.extraFlakes.length - 1; i >= 0; i--) {
        const ef = this.extraFlakes[i];
        ef.life -= dt;
        if (ef.life <= 0) { this.extraFlakes.splice(i, 1); continue; }
        ef.vy += 125 * dt;
        ef.vx *= 0.985;
        ef.x = (ef.x + ef.vx * dt + w) % w;
        ef.y += ef.vy * dt;
        if (ef.y > h) ef.y = -6;
        ctx.globalAlpha = Math.min(0.95, ef.life / ef.maxLife * 1.8);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillText(ef.ch, ef.x, ef.y);
      }
      ctx.globalAlpha = 1;
    }

    // Взлетающие ракеты ASCII-салюта
    if (this.rockets.length > 0) {
      ctx.font = `700 ${fontSize + 3}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.textBaseline = 'middle';
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const rk = this.rockets[i];
        rk.progress += dt / rk.duration;
        if (rk.progress >= 1) {
          this.spawnSparkBurst(rk.tx, rk.ty, 52, rk.pal);
          this.pulseBeat(0.55);
          if (this.onFireworkBurst) this.onFireworkBurst();
          this.rockets.splice(i, 1);
          continue;
        }
        const ease = 1 - Math.pow(1 - rk.progress, 2.2);
        const cxR = rk.startX + (rk.tx - rk.startX) * ease;
        const cyR = rk.startY + (rk.ty - rk.startY) * ease;
        ctx.fillStyle = '#fef08a';
        ctx.fillText('✦', cxR, cyR);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
        ctx.fillText(':', cxR - (rk.tx - rk.startX) * 0.02, cyR + 10);
        ctx.fillText('.', cxR - (rk.tx - rk.startX) * 0.04, cyR + 20);
      }
    }

    // Искры салютов и украшений
    if (this.sparks.length > 0) {
      ctx.font = `700 ${fontSize + 3}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.textBaseline = 'middle';
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.life -= dt;
        if (sp.life <= 0) { this.sparks.splice(i, 1); continue; }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 125 * dt;
        sp.vx *= 0.982;
        ctx.globalAlpha = Math.max(0, Math.min(1, sp.life / sp.maxLife * 1.45));
        ctx.fillStyle = sp.col;
        ctx.fillText(sp.ch, sp.x, sp.y);
      }
      ctx.globalAlpha = 1;
    }

    // Лёгкий звёздный след за курсором/пальцем
    if (this.trails.length > 0) {
      ctx.font = `600 ${fontSize + 1}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.textBaseline = 'middle';
      for (let i = this.trails.length - 1; i >= 0; i--) {
        const tr = this.trails[i];
        tr.life -= dt;
        if (tr.life <= 0) { this.trails.splice(i, 1); continue; }
        tr.x += tr.vx * dt;
        tr.y += tr.vy * dt;
        ctx.globalAlpha = Math.max(0, tr.life / tr.maxLife * 0.85);
        ctx.fillStyle = tr.col;
        ctx.fillText(tr.ch, tr.x, tr.y);
      }
      ctx.globalAlpha = 1;
    }

    // Падающие звёзды желаний
    if (this.shootingStars.length > 0) {
      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const ss = this.shootingStars[i];
        ss.life -= dt;
        if (ss.life <= 0) { this.shootingStars.splice(i, 1); continue; }
        ss.x += ss.vx * dt;
        ss.y += ss.vy * dt;
        ss.vy -= 14 * dt; // мягкая восходящая дуга в небо
        ss.tail.unshift({ x: ss.x, y: ss.y });
        if (ss.tail.length > 16) ss.tail.pop();

        const alpha = Math.min(1, ss.life / ss.maxLife * 1.6);
        ctx.font = `700 ${fontSize + 4}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
        ctx.textBaseline = 'middle';
        for (let k = 0; k < ss.tail.length; k++) {
          const p = ss.tail[k];
          ctx.globalAlpha = alpha * (1 - k / ss.tail.length) * 0.85;
          ctx.fillStyle = k < 3 ? '#ffffff' : (k < 8 ? '#fef08a' : '#93c5fd');
          ctx.fillText(k === 0 ? '✦' : (k < 5 ? '*' : '·'), p.x, p.y);
        }
        if (ss.text) {
          ctx.globalAlpha = alpha * 0.92;
          ctx.font = '600 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          ctx.fillStyle = '#fef08a';
          ctx.fillText(`✦ ${ss.text}`, Math.max(16, Math.min(w - 220, ss.x - 24)), ss.y + 22);
        }
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  destroy() {
    cancelAnimationFrame(this._raf);
    this._ro.disconnect();
  }
}
