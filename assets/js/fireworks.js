import * as T from '../vendor/three.module.min.js';

const gold = [1, .57, .14], pearl = [1, .92, .72];
const shells = [
  { outer: gold, inner: pearl, willow: true },
  { outer: [1, .075, .19], inner: gold },
  { outer: [.08, .85, 1], inner: pearl, ring: true },
  { outer: [.62, .25, 1], inner: [1, .47, .22] },
];

// Каждая точка следа повторяет путь головки с задержкой lag.
// Время отсчитывается от раскрытия. Форма следа не зависит от частоты кадров.
const vertexShader = `
  attribute vec4 spark;
  attribute vec3 tint;
  uniform float time, flight, scale, bend, gravity, flicker;
  uniform vec3 start;
  varying vec3 light;
  varying float flare;
  void main() {
    float kind = spark.x, lag = spark.y, life = spark.z, seed = spark.w;
    float t = time - lag;
    vec3 p = position;
    float size, power;
    flare = 0.;
    if (kind == 0.) {
      float u = clamp(1. + t / flight, 0., 1.);
      p = start * (1. - u);
      p.y *= 1. - .72 * u;
      p.x += bend * sin(u * 3.14159) + .006 * sin(26. * u) * sin(u * 3.14159);
      p += position * lag;
      p.y -= lag * lag * .38;
      power = (1. - smoothstep(.02, life, lag)) * step(-flight, t) * step(t, 0.);
      size = lag == 0. ? 76. : 6. + 12. * seed;
      flare = lag == 0. ? 1. : 0.;
      power *= lag == 0. ? 2. : (.3 + seed) * (.8 + flicker * .2 * sin(47. * time + 93. * seed));
    } else if (kind == 1.) {
      size = 230.;
      flare = 1.;
      power = step(0., time) * 1.6 * exp(-9. * max(0., time));
    } else if (kind == 3.) {
      // Вторая россыпь у концов лучей. lag задаёт момент отделения от основного луча.
      float angle = 6.28318 * seed;
      float dt = max(0., t);
      p *= 1. - exp(-2.55 * lag);
      p.xy += vec2(.035, -gravity) * time * time;
      p.xy += vec2(cos(angle), sin(angle)) * life * (1. - exp(-7. * dt));
      size = 9. + 12. * seed;
      power = step(0., t) * 1.85 * exp(-9. * dt);
    } else {
      float age = max(0., t);
      float radius = 1. - exp(-2.55 * age);
      p *= radius;
      p.y -= gravity * age * age + .21 * lag * lag;
      p.x += .035 * age * age;
      p.xy += lag * .027 * vec2(sin(121. * seed), cos(197. * seed));
      float fade = 1. - smoothstep(.48 * life, life, time);
      float twinkle = .5 + .5 * sin(173. * seed + time * (21. + 27. * seed));
      float tail = lag / (.04 + .36 * life);
      power = fade * smoothstep(0., .08, t);
      if (lag == 0.) {
        size = 15. + 13. * seed;
        power *= 1.78 + flicker * (twinkle - .5);
      } else {
        size = 4.5 + 7. * seed;
        power *= (.23 + 1.04 * seed) * (1. - tail)
           * mix(1., twinkle * twinkle * 2., flicker * smoothstep(.08, .4, tail));
      }
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
    gl_PointSize = max(1., size * scale);
    light = tint * power;
    if (power < .008) gl_Position = vec4(2., 2., 2., 1.);
  }`;

const fragmentShader = `
  varying vec3 light;
  varying float flare;
  void main() {
    vec2 p = abs(gl_PointCoord * 2. - 1.);
    float r = length(p);
    float halo = .58 * exp(-4.8 * r) + 1.75 * exp(-70. * r * r);
    float rays = flare * exp(-50. * min(p.x, p.y) - 4. * r);
    vec3 glow = light * (halo + rays) * (1. - smoothstep(.65, 1., r));
    gl_FragColor = vec4(glow, min(1., max(glow.r, max(glow.g, glow.b))));
  }`;

function particles(shell, reduced) {
  const positions = [], sparks = [], colors = [];
  function add(vector, color, kind, lag, life) {
    positions.push(...vector);
    colors.push(...color);
    sparks.push(kind, lag, life, Math.random());
  }

  const zero = [0, 0, 0];
  add(zero, pearl, 0, 0, 1);
  for (let i = 1; i <= 420; i++) {
    const lag = .8 * (i / 420) ** 1.6;
    add([.24 * (Math.random() - .5), -.3 * Math.random(), 0], gold, 0, lag, .24 + .56 * Math.random());
  }
  if (!reduced) add(zero, pearl, 1, 0, 0);

  // Равномерно распределяем лучи по сфере. У кольца внешние лучи лежат в наклонной плоскости.
  const arms = reduced ? 44 : shell.willow ? 108 : 144;
  for (let i = 0; i < arms; i++) {
    const core = i % 4 === 0;
    const ring = shell.ring && !core;
    const angle = i * 2.39996 + .045 * Math.random();
    const z = ring ? 0 : 2 * (i + .5) / arms - 1;
    const r = Math.sqrt(1 - z * z);
    const length = core ? .32 + .24 * Math.random() : ring ? 1 : .73 + .34 * Math.random();
    const x = length * r * Math.cos(angle), y = length * r * Math.sin(angle);
    const velocity = ring ? [x, y * .71 + x * .23, -.44 * y] : [x, y, length * z];
    const color = core ? shell.inner : shell.outer;
    const life = (core ? 1.2 : shell.willow ? 2.55 : 1.75) * (.72 + .35 * Math.random());
    if (!reduced && !core && i % 3 === 0) {
      const delay = .35 + Math.random() * (shell.willow ? 1.04 : .56);
      for (let j = 0; j < 14; j++) {
        add(velocity, j % 3 ? gold : pearl, 3, delay, .045 + .115 * Math.random());
      }
    }
    const samples = shell.willow ? 78 : 48;
    for (let j = 0; j <= samples; j++) {
      const lag = (.04 + .36 * life) * (j / samples) ** 1.55;
      add(velocity, j > samples * .45 ? gold : color, 2, lag, life);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('spark', new T.Float32BufferAttribute(sparks, 4));
  geometry.setAttribute('tint', new T.Float32BufferAttribute(colors, 3));
  return geometry;
}

export class Fireworks {
  constructor(scene, camera, canvas, sound, flash) {
    this.scene = scene;
    this.camera = camera;
    this.canvas = canvas;
    this.sound = sound;
    this.flash = flash;
    this.active = new Set();
    this.queue = [];
    this.next = 0;
    this.started = 0;
  }

  salvo(reduced, midnight = false) {
    if (midnight) this.clear();
    if (this.queue.length || (reduced && this.active.size)) return;
    const portrait = this.camera.aspect < 1.05;
    const shots = portrait
      ? [[0, .23, .235], [.48, .78, .31], [1.19, .26, .26], [2, .77, .225], [2.14, .21, .245]]
      : [[0, .495, .265], [.48, .867, .32], [1.19, .34, .172], [2, .86, .29], [2.14, .475, .24]];
    this.queue = reduced ? [] : shots.slice(1);
    if (midnight && !reduced) {
      // Три волны с паузами между ними, пока звучат двенадцать ударов.
      for (const offset of [5, 10]) {
        for (const [delay, x, y] of shots) {
          this.queue.push([offset + delay, offset === 5 ? 1-x : x, y]);
        }
      }
    }
    this.started = performance.now();
    this.next = 0;
    this.launch(shots[0][1], shots[0][2], reduced, this.started);
  }

  launch(x, y, reduced, now = performance.now()) {
    if (this.active.size >= 8) return;
    const { camera, canvas } = this;
    const portrait = camera.aspect < 1.05;
    const shell = shells[this.next++ % shells.length];
    const plane = new T.Plane(new T.Vector3(0, 0, 1), 3.8);
    const ray = new T.Raycaster();
    function at(u, v) {
      ray.setFromCamera(new T.Vector2(u * 2 - 1, 1 - v * 2), camera);
      return ray.ray.intersectPlane(plane, new T.Vector3());
    }
    // Точка старта и радиус зависят от проекции, в том числе после зума и сдвига камеры.
    const side = x < (portrait ? .5 : .68) ? -1 : 1;
    const target = at(x, T.MathUtils.clamp(y, .1, .61));
    const besideNote = !portrait && x > .4 && x < .6;
    const startX = besideNote ? .488 : x + side * (portrait ? .16 : .052);
    const origin = at(T.MathUtils.clamp(startX, .04, .96), portrait ? .72 : .87);
    const radius = at(.5, .5).distanceTo(at(.5, .5 - .32 * Math.min(1, camera.aspect))) * (reduced ? .7 : 1);
    const flight = .91 + Math.random() * .19;
    const material = new T.ShaderMaterial({
      // Суммируем свет и сохраняем покрытие искр при наложении холста на фото.
      transparent: true, depthWrite: false, blending: T.CustomBlending,
      blendSrc: T.OneFactor, blendDst: T.OneFactor,
      blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
      vertexShader, fragmentShader,
      uniforms: {
        time: { value: -flight }, flight: { value: flight },
        start: { value: origin.sub(target).divideScalar(radius) },
        scale: { value: T.MathUtils.clamp(Math.min(canvas.width, canvas.height) / 850, .8, 2.5) },
        gravity: { value: shell.willow ? .24 : .16 },
        bend: { value: besideNote ? .115 : side * (.085 + Math.random() * .13) },
        flicker: { value: reduced ? 0 : 1 },
      },
    });
    const points = new T.Points(particles(shell, reduced), material);
    points.frustumCulled = false;
    points.position.copy(target);
    points.scale.setScalar(radius);
    this.scene.add(points);
    const pan = 1.45 * (x - .5);
    this.active.add({ points, pan, shell, reduced, burstAt: now + flight * 1000 });
    this.sound?.('launch', pan, flight);
  }

  update(now) {
    if (!this.active.size && !this.queue.length) return;
    while (this.queue.length && now - this.started >= this.queue[0][0] * 1000) {
      const [, x, y] = this.queue.shift();
      this.launch(x, y, false, now);
    }
    for (const shot of this.active) {
      const { points, pan, shell, reduced } = shot;
      const time = points.material.uniforms.time;
      const before = time.value;
      time.value = (now - shot.burstAt) / 1000;
      // После длинной паузы не воспроизводим устаревшие звуки и вспышки.
      if (before < 0 && time.value >= 0 && time.value < .35) {
        if (!reduced) this.flash(points.position, shell.outer);
        this.sound?.('burst', pan, shell.willow ? 1.65 : 1.05);
      }
      if (time.value > (shell.willow ? 2.75 : 1.9)) this.remove(shot);
    }
  }

  remove(shot) {
    const { points } = shot;
    this.scene.remove(points);
    points.geometry.dispose();
    points.material.dispose();
    this.active.delete(shot);
  }

  clear() {
    this.queue = [];
    for (const shot of this.active) this.remove(shot);
  }
}
