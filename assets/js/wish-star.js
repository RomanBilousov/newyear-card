import * as T from '../vendor/three.module.min.js';

// Координаты дуги задаём в долях кадра. Так хвост остаётся над поздравлением
// при смене ориентации телефона и при приближении камеры к ёлке.
const vertexShader = `
  uniform float time, flight, reduced;
  uniform vec2 viewport, target;
  varying float kind, power, spin;
  varying vec3 tint;

  vec2 arc(float u, bool portrait) {
    float start = portrait ? .38 : .285;
    float arch = min(.154, .58 * target.y);
    return mix(vec2(.045, start),target,u) - vec2(0.,arch*sin(u*3.14159));
  }

  void main() {
    bool portrait = viewport.x < 1.05 * viewport.y;
    float unit = min(viewport.x, viewport.y);
    float scale = clamp(unit / 950., .68, 2.3);
    float seed = position.z;
    float age = time - flight;
    kind = position.x;
    spin = time * .88;
    float size;
    vec2 p;
    if (kind < .5) {
      float u = clamp(time/flight,0.,1.);
      p = arc(u, portrait);
      float flash = exp(-24.*age*age);
      size = 174. + 60.*flash;
      power = smoothstep(0.,.26,time) * (1.-smoothstep(.15,.76,age));
      tint = vec3(1.,.68,.23);
    } else if (kind < 2.5) {
      // Частица остаётся в точке выброса, затем сносится вниз и в сторону.
      float lag = position.y;
      float u = (time - lag) / flight;
      float tail = lag / 2.25;
      float phase = seed * 791.;
      p = arc(u, portrait);
      float wave = sin(28.*u + 2.5*time + mod(phase,3.14));
      vec2 drift = vec2(.024*sin(phase), .062*cos(phase*1.7) + .043*tail);
      if (kind < 1.5) {
        drift *= .16;
        size = 4. + 8.*seed;
        power = .54;
      } else {
        size = 7. + 24.*pow(seed,5.);
        power = .27 + 1.65 * pow(.5+.5*cos(phase + time*(6.+7.*seed)), 4.);
      }
      p += unit/viewport * (drift * tail + vec2(0.,.018*wave*sqrt(tail)));
      power *= (1.-smoothstep(.08,1.,tail))*smoothstep(0.,.08,u)*(1.-step(1.,u));
      tint = mix(vec3(1.,.54,.12),vec3(1.,.95,.75),seed);
      if (seed < .12) tint = vec3(.47,.81,1.);
    } else {
      float a = position.y;
      float t = max(0., age);
      float radius = (.025 + .14*seed) * (1.-exp(-3.5*t));
      p = arc(1., portrait) + unit/viewport * (radius*vec2(cos(a),sin(a)) + vec2(0.,.048*t*t));
      size = 11.+26.*fract(a*45.);
      power = smoothstep(0.,.12,age) * (1.-smoothstep(.25,1.7,age)) * (.9+.72*sin(42.*seed+11.*t));
      tint = mix(vec3(1.,.57,.16),vec3(1.,.96,.78),seed);
    }
    if (reduced > .5) {
      p = target;
      spin = 0.;
      power = smoothstep(0.,.5,time) * (1.-smoothstep(.65,1.6,time));
    }
    gl_Position = vec4(p*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
    gl_PointSize = size * scale;
    if (power < .005) gl_Position = vec4(2.,2.,2.,1.);
  }`;

const fragmentShader = `
  varying float kind, power, spin;
  varying vec3 tint;
  void main() {
    vec2 p = gl_PointCoord * 2. - 1.;
    float r = length(p);
    vec2 q = abs(p);
    float rays = exp(-48.*min(q.x,q.y)-3.8*r);
    vec3 glow;
    if (kind < .5) {
      float a = atan(p.x,-p.y) + spin;
      float sector = abs(mod(a+.628319,1.256637)-.628319);
      float edge = r*(cos(sector)+2.42*sin(sector));
      float star = 1.-smoothstep(.38,.41,edge);
      float facet = .5+.5*sin(5.*a);
      vec3 gold = mix(vec3(1.,.57,.08),vec3(1.,1.,.87),facet);
      glow = star * gold + tint*(.78*exp(-4.8*r)+rays) + vec3(exp(-60.*r*r));
    } else {
      glow = tint * (exp(-12.*r*r) + .27*exp(-4.*r) + step(1.5,kind)*rays);
    }
    glow *= power * (1.-smoothstep(.76,1.,r));
    gl_FragColor = vec4(glow, min(1.,max(max(glow.r, glow.g),glow.b)));
  }`;

function makeStar() {
  const particles = [0, 0, 0];
  for (let i = 0; i < 3600; i++) {
    particles.push(i % 3 ? 1 : 2, 2.25 * i / 3600, Math.random());
  }
  for (let i = 0; i < 115; i++) particles.push(3, i * 2.39996, Math.random());
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(particles, 3));
  const material = new T.ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthTest: false, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor,
    blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    uniforms: {
      target: { value: new T.Vector2() }, viewport: { value: new T.Vector2() }, time: { value: 0 },
      flight: { value: 0 }, reduced: { value: 0 },
    },
  });
  const star = new T.Points(geometry, material);
  star.frustumCulled = false;
  star.renderOrder = 10;
  return star;
}

export class WishStar {
  constructor(scene) {
    this.scene = scene;
    this.stop();
  }

  launch(reduced, now = performance.now()) {
    if (!this.star) {
      this.star = makeStar();
      this.scene.add(this.star);
    }
    this.turn = this.shine = 0;
    this.started = now;
    this.flight = reduced ? 0 : 3.45;
    this.star.visible = true;
    this.star.geometry.setDrawRange(0, reduced ? 1 : Infinity);
    this.star.material.uniforms.flight.value = this.flight || 1;
    this.star.material.uniforms.reduced.value = reduced ? 1 : 0;
    return this.flight;
  }

  update(now, canvas, topper) {
    if (!this.star?.visible) return;
    const age = Math.max(0, now - this.started) / 1000;
    const elapsed = age - this.flight;
    const uniforms = this.star.material.uniforms;
    uniforms.time.value = age;
    uniforms.viewport.value.set(canvas.width, canvas.height);
    uniforms.target.value.set((1 + topper.x) / 2, (1 - topper.y) / 2);
    if (elapsed < 0) return;
    const duration = this.flight ? 4.2 : 1.6;
    const flare = this.flight ? .86 + .54 * Math.exp(-elapsed * 3) : .8;
    this.shine = flare * T.MathUtils.smoothstep(elapsed, 0, this.flight ? .09 : .46)
      * (1 - T.MathUtils.smoothstep(elapsed, duration * .55, duration));
    const previous = this.turn;
    if (this.flight) this.turn = 2 * Math.PI * T.MathUtils.smootherstep(elapsed, 0, duration);
    const delta = this.turn - previous;
    if (elapsed >= duration) this.stop();
    if (this.flight) return delta;
  }

  stop() {
    this.shine = this.turn = 0;
    if (this.star) this.star.visible = false;
  }

  dispose() {
    if (!this.star) return;
    this.scene.remove(this.star);
    this.star.geometry.dispose();
    this.star.material.dispose();
    this.star = null;
  }
}
