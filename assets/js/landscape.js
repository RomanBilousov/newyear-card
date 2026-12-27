// Фон открытки в координатах фотографии 860 × 484. На узком экране
// камин и окно попадают в разные фрагменты одной и той же фотографии.
const { sin, cos, PI } = Math;

function haze(c, x, y, w, h, tint) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, tint);
  g.addColorStop(1, 'transparent');
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

function aurora(c, t) {
  const curtain = c.createLinearGradient(0, -100, 0, 8);
  curtain.addColorStop(0, '#6264ff00');
  curtain.addColorStop(0.48, '#53aaff36');
  curtain.addColorStop(0.86, '#27ebb074');
  curtain.addColorStop(0.94, '#adffe5a0');
  curtain.addColorStop(1, '#16ecdc00');
  c.save();
  c.fillStyle = curtain;
  // Узкие столбы света складываются в складки с разной скоростью дрейфа.
  for (let x = 250; x < 848; x += 1.5) {
    const u = (x - 250) / 598;
    const s = sin(12 * u - t * 0.46 + 1.4 * sin(u * 7 + t * 0.27));
    const y = 226 - 131 * u + 15 * s + 6 * cos(22 * u + t * 0.32);
    const strength = sin(PI * u) ** 0.8 * (0.57 + 0.26 * s + 0.08 * sin(x * 1.91 + t));
    c.save();
    c.transform(1, 0, -0.27, 0.88 + 0.18 * sin(21 * u + 0.56 * t) + 0.045 * sin(x * 0.42 + t), x, y);
    c.globalAlpha = strength;
    c.fillRect(0, -100, 1.95, 108);
    c.restore();
  }
  c.restore();
  for (let i = 0; i < 4; i++) {
    const x = 420 + 92 * i + 55 * sin(t * 0.34 + i);
    const tint = i % 2 ? '#27eace48' : '#626fff54';
    haze(c, x, 198 - 28 * i, 100, 46, tint);
    haze(c, x, 360, 65, 32, tint);
  }
  c.fillStyle = '#69ffea';
  for (let i = 0; i < 160; i++) {
    const x = 350 + ((i * 193) % 444),
      y = 330 + ((i * 47) % 61);
    c.globalAlpha = 0.11 * (0.5 + 0.5 * sin(x * 0.12 + t * 1.85 + y)) * sin(((y - 329) / 62) * PI);
    c.fillRect(x + sin(t + i) * 6, y, 3 + 9 * sin(i * 7) ** 2, 0.8);
  }
  c.globalAlpha = 1;
}

// Тёмный силуэт на подсвеченном участке неба. Олени скачут вразнобой.
function fly(c, t, w, h, moonX, moonY, { deer, horns, sleigh }) {
  const p = (((t + 29) % 46) - 38) / 8;
  if (p < 0) return;
  const k = Math.min(w / 480, h / 520, 1.45);
  const x = p * (w + 320 * k) - 102 * k;
  const y = Math.max(83, moonY + 12) + 0.045 * h * sin((PI * (moonX - x)) / w);
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  haze(c, -46, 0, 143, 42, '#80d3f778');
  for (let i = 0; i < 95; i++) {
    const r = i / 95;
    c.fillStyle = 'rgba(255,222,139,' + (1 - r) * (0.5 + 0.5 * sin(i * 12 + t * 5)) + ')';
    c.fillRect(-112 - i * 1.7, 2 + sin(i * 0.37 + t * 3) * (2 + 12 * r), 1.8, 1.8);
  }
  c.fillStyle = c.strokeStyle = '#071427';
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-77, -8);
  c.quadraticCurveTo(-36, 8, 35, -6);
  c.stroke();
  for (let i = 0; i < 3; i++) {
    const phase = t * 5.6 + i * 2;
    c.save();
    c.translate(32 - i * 39, -5 + i * 2 + 2 * sin(phase));
    c.rotate(-0.12 + 0.06 * cos(phase));
    c.fill(deer);
    c.lineWidth = 1.25;
    c.stroke(horns);
    for (const d of [-1, 1])
      for (const j of [-1, 1]) {
        const reach = cos(phase + j * 0.68);
        c.beginPath();
        c.moveTo(d * 6, 1);
        c.lineTo(d * (7 + reach * 4), 6 + j);
        c.lineTo(d * (9 + reach * 6) - 3, 10 + j - reach * 2);
        c.lineWidth = 1.7;
        c.stroke();
      }
    if (!i) {
      haze(c, 16, -8, 5, 5, '#ff7145');
      c.fillStyle = '#ffc068';
      c.fillRect(15, -9, 2, 2);
    }
    c.restore();
  }
  c.translate(-89, 3 + sin(t * 3));
  c.fill(sleigh);
  c.lineWidth = 2;
  c.stroke(new Path2D('M-11 0L-9 5M9 0L7 5M-18 5H13Q22 5 21 0'));
  c.restore();
}

function fire(c, t, light) {
  c.globalAlpha = light;
  haze(c, 12, 302, 124, 135, '#ff83267d');
  haze(c, 15, 414, 65, 80, '#ffad446b');
  for (const [x, y] of [
    [34, 112],
    [103, 121],
    [118, 118],
    [133, 143],
  ]) {
    haze(c, x, y, 18, 25, '#ffb2478a');
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 35 + t * (3 + (i % 5));
    const x = 1 + i * 3.2,
      y = 323 + 5 * sin(i);
    const h = (31 + 18 * cos(a) + 8 * sin(i + t * 8)) * (1 - i * 0.038);
    const w = 5 + 2 * cos(i + t * 2.1);
    const g = c.createLinearGradient(x, y, x, y - h);
    g.addColorStop(0, '#fff099cf');
    g.addColorStop(0.55, '#ff86227a');
    g.addColorStop(1, '#ff630000');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - w, y);
    c.bezierCurveTo(x - w * 2, y - h * 0.55, x + 7 * cos(a), y - h * 0.62, x + 8 * sin(a), y - h);
    c.quadraticCurveTo(x + 2 * w, y - 0.24 * h, x + w, y);
    c.fill();
  }
  for (let i = 0; i < 28; i++) {
    const f = (i * 0.731 + t * (0.46 + 0.23 * sin(7 * i))) % 1;
    c.globalAlpha = (1 - f) * 0.93;
    c.fillStyle = '#ffbc4b';
    c.fillRect(5 + ((i * 23) % 40) + sin(i + t * 5) * 5, 325 - f * (64 + 24 * sin(i * 32)), 0.95, 1 + f * 2);
  }
  c.globalAlpha = 1;
}

function windowSnow(c, t) {
  c.save();
  c.beginPath();
  for (const [x, w] of [
    [700, 38],
    [752, 30],
    [790, 21],
  ]) {
    for (const [y, h] of [
      [1, 43],
      [66, 53],
      [142, 61],
      [220, 72],
    ])
      c.rect(x, y, w, h);
  }
  c.clip();
  c.fillStyle = '#e0ebff';
  for (let i = 0; i < 196; i++) {
    const z = 0.5 + 0.5 * sin(i * 113);
    c.globalAlpha = 0.25 + 0.6 * z;
    c.beginPath();
    c.arc(
      696 + ((i * 31.1) % 123) + sin(t * 1.5 + i) * 6,
      (i * 131 + t * (12 + 23 * z)) % 300,
      0.48 + z * 0.94,
      0,
      2 * PI,
    );
    c.fill();
  }
  c.restore();
}

export class Landscape {
  constructor(stage, warm) {
    this.warm = warm;
    if (!warm) {
      this.deer = new Path2D(
        'M-11 -2 Q-14 -7 -16 -6 L-12 0 Q-11 4 -6 4 Q2 6 7 3 L11 -6 L16 -6 L17 -9 L12 -10 L8 -14 L8 -10 L3 -4 Q-4 -6 -11 -2Z',
      );
      this.horns = new Path2D('M11 -10 Q6 -13 5 -20 M7 -14 L2 -15 L0 -19 M6 -17 L9 -20 M12 -10 L11 -16 L14 -18');
      this.sleigh = new Path2D(
        'M-22 -10 Q-18 -10 -17 -7 Q-15 -19 -6 -13 L-2 -9 L0 -14 L4 -16 L0 -18 L-4 -16 L0 -21 L6 -20 L8 -15 L6 -13 L11 -9 L15 -11 L12 -6 L18 -7 L20 -10 Q20 -2 12 1 H-10 Q-17 0 -22 -10Z',
      );
    }
    this.sky = document.createElement('canvas');
    this.sky.className = 'landscape';
    this.sky.setAttribute('aria-hidden', 'true');
    stage.prepend(this.sky);
    this.ctx = this.sky.getContext('2d');
  }

  draw(t, w, h, reduced) {
    const c = this.ctx;
    if (!c) return;
    const light = reduced ? 0.66 : 0.7 + 0.13 * sin(8 * t) + 0.08 * cos(17 * t) + 0.08 * sin(5 * t);
    if (this.w === w && this.h === h && this.reduced === reduced && (reduced || t - this.last < 1 / 30))
      return light;
    this.last = t;
    this.reduced = reduced;
    if (w !== this.w || h !== this.h) {
      this.w = w;
      this.h = h;
      this.sky.width = w;
      this.sky.height = h;
    }
    c.clearRect(0, 0, w, h);
    const portrait = w / h < 1.05;
    const scale = portrait ? (0.74 * h) / 484 : Math.max(w / 860, h / 484);
    const left = (w - 860 * scale) * (this.warm ? 0.86 : portrait ? 0.66 : 0.5);
    const top = portrait ? 0 : h - 484 * scale;
    const time = reduced ? 0 : t;
    c.save();
    c.translate(left, top);
    c.scale(scale, scale);
    if (this.warm) {
      if (!reduced) windowSnow(c, time);
      c.translate(-left / scale, 0);
      fire(c, time, light);
    } else aurora(c, time);
    c.restore();
    if (!this.warm) {
      let mx = left + 747 * scale,
        my = top + 40 * scale;
      // На телефоне луна на фотографии остаётся за краем кадра.
      if (mx > w + 8 || my < -8) {
        mx = w * 0.81;
        my = Math.max(87, h * 0.115);
        haze(c, mx, my, 38, 38, '#c7edff2e');
        c.save();
        c.translate(mx, my);
        c.fillStyle = '#fff6de';
        c.fill(new Path2D('M5 -9 A10 10 0 1 1 -9 5 A11 11 0 0 0 5 -9'));
        c.restore();
      }
      if (!reduced) fly(c, t, w, h, mx, my, this);
    }
    return light;
  }
}
