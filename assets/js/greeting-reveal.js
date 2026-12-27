// Привязываем полёт к проекции звезды и к реальному размеру поздравления.
const flight = .64;
const trace = 1.12;

function trail(path, start, duration) {
  const curve = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  curve.setAttribute('d', path);
  const length = curve.getTotalLength();
  const count = Math.ceil(length / 2);
  return Array.from({ length: count + 1 }, (_, i) => {
    const u = i / count;
    const { x, y } = curve.getPointAtLength(length * u);
    const a = Math.random() * Math.PI * 2;
    const speed = 10 + Math.random() ** 2 * 84;
    return { x, y, birth: start + duration * u, vx: Math.sin(a)*speed,
      vy: Math.cos(a)*speed, life: .36 + Math.random()*.64, phase: a*7 };
  });
}

function paths(star, width, height, rect) {
  const x = (1 + star.x) * width/2, y = (1 - star.y) * height/2;
  const { left, right, top, bottom } = rect;
  const mid = (left + right)/2;
  const portrait = width / height < 1.05;
  const bend = portrait ? -width*.52 : (mid-x)*.48;
  const approach = portrait ? mid + bend*.65 : mid + (x-mid)*.14;
  const arc = `M${x} ${y} C${x+bend} ${y-height*.08} ${approach} ${top-height*.13} ${mid} ${top}`;
  return [
    trail(arc, 0, flight),
    ...[-1, 1].map(side => {
      const edge = side < 0 ? left : right;
      const inner = edge - side*20;
      return trail(`M${mid} ${top} H${inner} Q${edge} ${top} ${edge} ${top+20}
        V${bottom-20} Q${edge} ${bottom} ${inner} ${bottom} H${mid}`, flight, trace);
    }),
  ];
}

function drawTrail(ctx, points, t, glow) {
  for (const { x, y, vx, vy, birth, life, phase } of points) {
    const age = t - birth;
    if (age < 0) break;
    if (age > life) continue;
    const pulse = (.5 + .5*Math.sin(phase + age*16)) ** 5;
    const fade = 1 - age/life;
    const head = Math.max(0, 1 - age/.035);
    if (age < .42) {
      ctx.globalAlpha = (1 - age/.42) ** 2;
      ctx.fillStyle = '#ffbe55';
      ctx.fillRect(x-1, y-1, 2, 2);
    }
    const px = x + vx*age, py = y + vy*age + 34*age*age;
    const radius = 3 + pulse*7 + head*13;
    ctx.globalAlpha = fade * (.26 + .62*pulse);
    ctx.drawImage(glow, px-radius, py-radius, radius*2, radius*2);
    ctx.fillStyle = '#ffefba';
    const r = .55 + pulse + head;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, 2*Math.PI);
    ctx.fill();
    if (pulse > .8 || head > .78) {
      const ray = 5*pulse + head*14;
      ctx.globalAlpha = Math.max(head, pulse*fade);
      ctx.fillRect(px-.5, py-ray, 1, 2*ray);
      ctx.fillRect(px-ray, py-.5, 2*ray, 1);
    }
  }
}

export function revealGreeting(sheet, star, show, onFinish) {
  const { width, height } = sheet.parentElement.getBoundingClientRect();
  const rect = sheet.querySelector('.greeting-glass').getBoundingClientRect();
  const trails = paths(star, width, height, rect);
  const canvas = document.createElement('canvas');
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = width*scale;
  canvas.height = height*scale;
  canvas.className = 'greeting-sparks';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  const glow = document.createElement('canvas');
  glow.width = glow.height = 64;
  const halo = glow.getContext('2d');
  if (!ctx || !halo) return show();
  const gradient = halo.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#fffadd');
  gradient.addColorStop(.19, '#ffb63296');
  gradient.addColorStop(1, '#ff860000');
  halo.fillStyle = gradient;
  halo.fillRect(0, 0, 64, 64);
  ctx.scale(scale, scale);
  ctx.globalCompositeOperation = 'lighter';
  sheet.after(canvas);

  let shown = false;
  const start = performance.now();
  function finish() {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', finish);
    canvas.remove();
    sheet.style.removeProperty('mask-image');
    if (!shown) show();
    onFinish();
  }
  function draw(now) {
    const t = (now - start)/1000;
    if (t >= flight + trace + 1) return finish();
    if (t >= flight) {
      const edge = ((t-flight)/trace * 1.6 - .3) * rect.height;
      sheet.style.maskImage = edge >= rect.height + 80 ? 'none'
        : `linear-gradient(black ${edge}px, transparent ${edge+rect.height*.3}px)`;
      if (!shown) {
        shown = true;
        show();
      }
    }
    ctx.clearRect(0, 0, width, height);
    for (const points of trails) drawTrail(ctx, points, t, glow);
    frame = requestAnimationFrame(draw);
  }
  window.addEventListener('resize', finish);
  let frame = requestAnimationFrame(draw);
  return finish;
}
