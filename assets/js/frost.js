// Рисуем лёд один раз при росте. Стирание меняет сам рисунок, без пиксельного чтения.
function layer(stage, name) {
  const canvas = document.createElement('canvas');
  canvas.className = name;
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  return canvas.getContext('2d');
}

function crystals(w, h) {
  const stems = [];
  function branch(x, y, a, len, depth, time) {
    const dx = Math.cos(a) * len,
      dy = Math.sin(a) * len;
    const end = time + len * 0.008;
    stems.push({ x, y, dx, dy, time, depth });
    if (!depth) return;
    for (let i = 1; i <= 5; i++) {
      const u = i / 6;
      for (const sign of [-1, 1]) {
        branch(
          x + dx * u,
          y + dy * u,
          a + (sign * Math.PI) / 3,
          len * (0.52 - u * 0.4) * (0.7 + Math.random() * 0.5),
          depth - 1,
          time + (end - time) * u,
        );
      }
    }
  }
  const size = Math.min(w * 0.19, h * 0.18, 146);
  for (const side of [-1, 1]) {
    const x = side < 0 ? 0 : w;
    for (let i = 0; i < 6; i++) {
      const a = i * 0.27 + 0.03;
      branch(x, h, side < 0 ? -a : Math.PI + a, size * (0.65 + 0.45 * Math.random()), 2, i * 0.14);
    }
    for (let i = 0; i < 7; i++) {
      const y = ((i + 0.32 + Math.random() * 0.3) * h) / 7;
      branch(x, y, side < 0 ? -1.22 : 4.36, size * (0.27 + 0.42 * Math.random()), 2, 0.34 + Math.random() * 2);
    }
  }
  return stems.sort((a, b) => a.time - b.time);
}

export class Frost {
  constructor(canvas, motion) {
    this.ice = layer(canvas.parentElement, 'ice');
    this.dust = layer(canvas.parentElement, 'gold-dust');
    this.motion = motion;
    this.motes = [];
  }

  nearEdge(x, y) {
    const depth = Math.min(this.w * 0.19, this.h * 0.18, 146);
    return Math.min(x, this.w - x) < (y > this.h - depth ? depth : depth * 0.45);
  }

  touch(x, y, wipe) {
    if (wipe && this.ice) {
      this.ice.globalCompositeOperation = 'destination-out';
      this.ice.lineWidth = 64;
      this.ice.lineCap = 'round';
      this.ice.beginPath();
      this.ice.moveTo(this.prevX ?? x, this.prevY ?? y);
      this.ice.lineTo(x, y);
      this.ice.stroke();
      this.prevX = x;
      this.prevY = y;
    } else this.prevX = this.prevY = null;
    if (this.motion.matches || !this.dust) return;
    const now = performance.now();
    const distance = now - this.last < 70 ? Math.hypot(x - this.x, y - this.y) : 0;
    const count = Math.min(9, 1 + Math.floor(distance / 5));
    for (let i = 0; i < count; i++) {
      const u = i / count;
      this.motes.push({
        x: x + ((this.x ?? x) - x) * u,
        y: y + ((this.y ?? y) - y) * u,
        born: now,
        vx: Math.random() * 50 - 25,
        vy: -Math.random() * 55,
        life: 0.4 + Math.random() * 0.6,
        r: Math.random() * 1.7 + 0.65,
      });
    }
    if (this.motes.length > 200) this.motes.splice(0, this.motes.length - 200);
    this.x = x;
    this.y = y;
    this.last = now;
  }

  update(now, w, h) {
    if (!this.ice || !this.dust) return;
    if (this.w !== w || this.h !== h) {
      this.w = w;
      this.h = h;
      this.birth = now;
      const scale = Math.min(devicePixelRatio, 2);
      for (const ctx of [this.ice, this.dust]) {
        ctx.canvas.width = w * scale;
        ctx.canvas.height = h * scale;
        ctx.scale(scale, scale);
      }
      this.stems = crystals(w, h);
      this.index = 0;
    }
    if (this.index < this.stems.length) {
      const c = this.ice;
      c.globalCompositeOperation = 'source-over';
      const elapsed = this.motion.matches ? 10 : (now - this.birth) / 1000;
      while (this.index < this.stems.length && this.stems[this.index].time <= elapsed) {
        const { x, y, dx, dy, depth } = this.stems[this.index++];
        c.lineWidth = 0.48 + depth * 0.42;
        c.strokeStyle = ['#c2e6ff53', '#c8edff73', '#e0f8ff97'][depth];
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + dx, y + dy);
        c.stroke();
      }
    }
    if (!this.motes.length) return;
    const c = this.dust;
    c.clearRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter';
    this.motes = this.motes.filter((p) => (now - p.born) * 0.001 < p.life);
    for (const p of this.motes) {
      const t = (now - p.born) * 0.001;
      const x = p.x + p.vx * t,
        y = p.y + p.vy * t + 114 * t * t;
      const r = p.r * (1 - t / p.life);
      c.globalAlpha = Math.min(1, r);
      c.fillStyle = '#ffb33935';
      c.beginPath();
      c.arc(x, y, r * 3, 0, 2 * Math.PI);
      c.fill();
      c.fillStyle = '#ffe495';
      c.fillRect(x - r, y - r, r * 2, r * 2);
      if (p.r > 1.88) {
        c.fillRect(x - 0.45, y - 4 * r, 0.9, r * 8);
        c.fillRect(x - 4 * r, y - 0.45, r * 8, 0.9);
      }
    }
  }
}
