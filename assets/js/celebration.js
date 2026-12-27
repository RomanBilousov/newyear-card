// Новый год наступает по часам получателя. Если вкладку открыли уже в январе,
// не запускаем бой часов заново при каждой перезагрузке.
export function remaining(now) {
  const seconds = Math.max(0, Math.ceil((new Date(2027, 0, 1).getTime() - now) / 1000));
  const pair = (n) => String(Math.floor(n) % 60).padStart(2, '0');
  return {
    seconds,
    days: Math.floor(seconds / 86400),
    clock: [pair((seconds / 3600) % 24), pair(seconds / 60), pair(seconds)].join(':'),
  };
}

export function countdown(ui, celebrate) {
  const clock = document.getElementById('countdown');
  let before = false;
  function tick() {
    const { seconds, days, clock: value } = remaining(Date.now());
    if (!seconds) {
      clock.textContent = ui.midnight;
      if (before) celebrate();
      return;
    }
    before = true;
    clock.textContent = ui.until + ' · ' + (days ? days + ' ' + ui.day + ' ' : '') + value;
    setTimeout(tick, 1010 - (Date.now() % 1000));
  }
  tick();
}

function outline(points) {
  return { points, edges: points.map((_, i) => [i, (i + 1) % points.length]) };
}
function crystal() {
  const points = [[50, 50]],
    edges = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const at = (r, b) => [50 + r * Math.sin(a) + b * Math.cos(a), 50 - r * Math.cos(a) + b * Math.sin(a)];
    const start = points.length;
    points.push(at(24, 0), at(44, 0));
    edges.push([0, start], [start, start + 1]);
  }
  return { points, edges };
}

export const shapes = [
  outline([
    [50, 27],
    [30, 13],
    [12, 20],
    [7, 40],
    [20, 62],
    [50, 89],
    [80, 62],
    [93, 40],
    [88, 20],
    [70, 13],
  ]),
  crystal(),
  outline([
    [50, 6],
    [75, 37],
    [63, 37],
    [86, 65],
    [70, 65],
    [95, 86],
    [57, 86],
    [57, 97],
    [43, 97],
    [43, 86],
    [5, 86],
    [30, 65],
    [14, 65],
    [37, 37],
    [25, 37],
  ]),
];

export function setupMagic(ui, cfg, ring, closePopovers) {
  const byId = (id) => document.getElementById(id);
  const globe = byId('keepsake');
  const stars = byId('stars');
  const map = byId('sky-map');
  const progress = byId('stars-progress');
  const mark = byId('monogram');
  const name = cfg.name || ui.keepsake;
  mark.textContent = cfg.name ? Array.from(name)[0] : '✧';
  byId('keepsake-name').textContent = name;
  if (name.length > 15) byId('keepsake-name').classList.add('long-name');
  byId('keepsake-wish').textContent = ui.wishes[cfg.role];
  byId('stars-title').textContent = ui.gather;
  byId('stars-again').textContent = ui.again;
  let shape = 0;

  function draw(index) {
    shape = index;
    map.replaceChildren();
    map.classList.remove('complete');
    Array.from(byId('shapes').children).forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === index)));
    const { points, edges } = shapes[index];
    const lit = new Set();
    const lines = edges.map(([a, b]) => {
      const line = document.createElement('i');
      if (index === 1 && a !== 0) line.className = 'crystal';
      const [x, y] = points[a];
      const dx = points[b][0] - x,
        dy = points[b][1] - y;
      line.style.left = x + '%';
      line.style.top = y + '%';
      line.style.width = Math.hypot(dx, dy) + '%';
      line.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
      map.append(line);
      return line;
    });
    function update() {
      const complete = lit.size === points.length;
      progress.textContent = complete ? ui.complete : ui.touch + ' · ' + lit.size + ' / ' + points.length;
      map.classList.toggle('complete', complete);
      edges.forEach(([a, b], i) => lines[i].classList.toggle('joined', lit.has(a) && lit.has(b)));
    }
    points.forEach(([x, y], i) => {
      const star = document.createElement('button');
      star.type = 'button';
      star.style.left = x + '%';
      star.style.top = y + '%';
      star.setAttribute('aria-label', ui.star + ' ' + (i + 1));
      star.setAttribute('aria-pressed', 'false');
      star.addEventListener('click', () => {
        if (lit.has(i)) return;
        lit.add(i);
        star.setAttribute('aria-pressed', 'true');
        ring(i, lit.size === points.length ? 3 : 1);
        update();
      });
      map.append(star);
    });
    update();
  }

  ui.shapes.forEach((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => draw(index);
    byId('shapes').append(button);
  });
  byId('stars-again').onclick = () => draw(shape);

  function openBall() {
    closePopovers();
    const from = (mark.hidden ? byId('btn-keepsake') : mark).getBoundingClientRect();
    globe.style.setProperty('--dx', from.x + from.width / 2 - innerWidth / 2 + 'px');
    globe.style.setProperty('--dy', from.y + from.height / 2 - innerHeight / 2 + 'px');
    globe.showModal();
  }

  for (const dlg of [globe, stars]) {
    const btn = byId('btn-' + dlg.id);
    const caption = dlg === globe ? ui.keepsake : ui.stars;
    btn.querySelector('span').textContent = caption;
    btn.title = caption;
    btn.setAttribute('aria-label', caption);
    const close = dlg.querySelector('.mini-close');
    close.setAttribute('aria-label', ui.close);
    close.onclick = () => dlg.close();
    dlg.addEventListener('click', (e) => {
      if (e.target !== dlg) return;
      const r = dlg.getBoundingClientRect();
      if (dlg === globe || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dlg.close();
    });
    btn.onclick = () => {
      if (dlg === globe) {
        ring(5, 2.5);
        openBall();
      } else {
        closePopovers();
        if (!map.childElementCount) draw(0);
        stars.showModal();
      }
    };
  }
  return openBall;
}
