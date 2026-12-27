import * as T from '../vendor/three.module.min.js';

const duration = 8;

// В вершинах хранятся координаты снежинки внутри потока. За оборот снег
// проходит перед кроной и за ней. Глубину проверяем относительно веток и игрушек.
const vertexShader = `
  uniform float time, strength, scale, reduced;
  attribute vec3 flake;
  varying float light, kind, spin, stretch;
  varying vec2 tangent;

  void main() {
    float seed = flake.x;
    kind = flake.z;
    float thaw = smoothstep(4.4, 7.9, time);
    float flow = time - .14 * sin(2.4*time) - .14 * pow(max(0., time-4.6), 2.);
    float h = fract(position.x + flow * (.235 + seed*.025));
    float spread = position.y;
    float offset = position.z;
    float a = 14.7*h + flow * 1.18 + offset + .34*sin(11.*h - flow);
    float r = 2.22 - 1.58*h + .2*sin(6.*h + flow*1.5) + spread;
    float y = h*5.08 + .14*sin(2.*a + flow) + .085*sin(17.*seed + time*4.);
    float front = smoothstep(0., .35, time*.68 - h + .16);
    float edge = smoothstep(0., .055, h) * (1. - smoothstep(.89, 1., h));
    r += thaw * (.3 + seed);
    y -= thaw * (1.3 + 1.6*seed);
    vec3 p = vec3(r*sin(a),y,r*cos(a));
    vec3 velocity = vec3(r*cos(a)*4.5,1.23,-r*sin(a)*4.5);
    if (reduced > .5) {
      p = vec3(2.2*sin(offset*8.), position.x*4.8 - time*.15, 2.2*cos(offset*8.));
      front = 1.;
      edge = .7;
      velocity = vec3(0.,-.15,0.);
    }
    vec4 eye = modelViewMatrix * vec4(p, 1.);
    vec3 v = mat3(modelViewMatrix) * velocity;
    vec2 drift = v.xy - v.z * eye.xy / eye.z;
    tangent = normalize(vec2(drift.x, -drift.y) + vec2(.0001));
    stretch = 1. + min(5., length(drift)*.37) * (1. - thaw);
    spin = seed*18. + time*(seed-.5)*3.5;
    float size = flake.y;
    light = front * edge * strength * smoothstep(.0,.32,p.y);
    // Оставляем контур звезды читаемым, когда поток проходит перед ней.
    light *= .18 + .82 * smoothstep(.16, .58, length(p.xy - vec2(0., 4.46)));
    if (kind < .5) {
      size *= stretch;
      light *= .44 + .56*seed;
    } else if (kind < 1.5) {
      light *= .60 + .35 * abs(cos(spin));
    } else {
      light *= .055;
    }
    gl_Position = projectionMatrix * eye;
    gl_PointSize = clamp(scale * size / max(.5, -eye.z), 1.5, 220.);
    if (light < .001 || eye.z > -.6) gl_Position = vec4(2.,2.,2.,1.);
  }`;

const fragmentShader = `
  uniform float gold;
  varying float light, kind, spin, stretch;
  varying vec2 tangent;
  void main() {
    vec2 p = gl_PointCoord * 2. - 1.;
    float radius = length(p);
    float alpha;
    if (kind < .5) {
      vec2 q = vec2(dot(p,tangent),dot(p,vec2(-tangent.y,tangent.x))*stretch);
      alpha = exp(-dot(q,q)*4.);
    } else if (kind < 1.5) {
      // Шесть лучей и парные боковые отростки у ближних снежинок.
      float angle = mod(atan(p.y,p.x) + spin + .523599, 1.047198) - .523599;
      vec2 q = radius * vec2(cos(angle), abs(sin(angle)));
      float branch = abs(q.x - q.y - .42);
      float d = min(q.y, max(branch*.72, q.y-.205));
      alpha = (1. - smoothstep(.024,.104,d)) + .4*exp(-radius*radius*4.);
    } else {
      alpha = exp(-radius*radius*4.5);
    }
    vec3 tint = mix(vec3(.89,.96,1.),vec3(1.,.74,.25)+.55*alpha,gold);
    gl_FragColor = vec4(tint, light * alpha * (1. - smoothstep(.73,1.,radius)));
  }`;

export class Snowstorm {
  constructor(scene) {
    this.scene = scene;
    this.turn = 0;
    this.shine = 0;
    this.cloud = null;
  }

  start(reduced, now = performance.now(), golden = false) {
    if (this.cloud?.visible) return 0;
    if (!this.cloud) {
      const positions = [], flakes = [];
      const random = Math.random;
      for (let i = 0; i < 6700; i++) {
        // Плотный гребень, рыхлый край, позёмка и отдельные крупные кристаллы.
        const kind = i % 11 === 0 ? 2 : i % 23 === 0 ? 1 : 0;
        const width = i % 5 === 0 ? 3.8 : .23 + random() ** 2;
        const jitter = () => (random() + random() + random() - 1.5) * width;
        positions.push(random(), jitter() * .43, jitter() * 1.6);
        const size = kind === 2 ? .44 + random()*.68 : kind === 1 ? .075 + random()*.105 : .018 + random()*.042;
        flakes.push(random(), size, kind);
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('flake', new T.Float32BufferAttribute(flakes, 3));
      const material = new T.ShaderMaterial({
        transparent: true, depthWrite: false, vertexShader, fragmentShader,
        uniforms: { time: { value: 0 }, scale: { value: 1 }, strength: { value: 0 }, reduced: { value: 0 }, gold: { value: 0 } },
      });
      this.cloud = new T.Points(geometry, material);
      this.cloud.frustumCulled = false;
      this.scene.add(this.cloud);
    }
    this.started = now;
    this.golden = golden;
    this.cloud.material.uniforms.gold.value = golden ? 1 : 0;
    this.turn = 0;
    this.seconds = reduced ? 3 : duration;
    this.cloud.geometry.setDrawRange(0, reduced ? 680 : Infinity);
    this.cloud.material.uniforms.reduced.value = reduced ? 1 : 0;
    this.cloud.visible = true;
    return this.seconds;
  }

  update(now, scale) {
    if (!this.cloud?.visible) return;
    const t = Math.max(0, (now - this.started) / 1000);
    const uniforms = this.cloud.material.uniforms;
    uniforms.time.value = t;
    uniforms.scale.value = scale;
    uniforms.strength.value = T.MathUtils.smoothstep(t, 0, .48)
      * (1 - T.MathUtils.smoothstep(t / this.seconds, .66, 1));
    const reduced = uniforms.reduced.value;
    this.shine = uniforms.strength.value * (reduced ? .45 : .82 + .18*Math.sin(4.1*t));

    // Приращение угла даёт ровно оборот при любом FPS. Перетаскивание
    // пропускает часть оборота и не возвращает ёлку к исходному углу.
    const previous = this.turn;
    this.turn = reduced ? 0 : 2 * Math.PI * T.MathUtils.smoothstep(t, 0, this.seconds);
    if (t >= this.seconds) this.stop();
    return this.turn - previous;
  }

  stop() {
    this.golden = false;
    this.shine = 0;
    if (this.cloud) this.cloud.visible = false;
  }

  dispose() {
    if (!this.cloud) return;
    this.scene.remove(this.cloud);
    this.cloud.geometry.dispose();
    this.cloud.material.dispose();
    this.cloud = null;
  }
}
