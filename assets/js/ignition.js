import * as T from '../vendor/three.module.min.js';
import { height, radius } from './fir.js';

const arrival = 3.1;
const smooth = T.MathUtils.smoothstep;

// Две искры с длинными хвостами сходятся у звезды. Высота и радиус
// вычисляются в системе координат ёлки, поэтому след движется вместе с ней.
function trails(top) {
  const geometry = new T.BufferGeometry();
  const seeds = [];
  for (const side of [0, 1]) {
    for (let i = 0; i < 1600; i++) seeds.push(i/1600, Math.random(), side);
  }
  for (let i = 0; i < 320; i++) seeds.push(i/320, Math.random(), 2);
  geometry.setAttribute('position', new T.Float32BufferAttribute(seeds, 3));
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor,
    blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    uniforms: {
      time: { value: 0 }, scale: { value: 1 }, arrival: { value: arrival }, top: { value: top },
      fir: { value: new T.Vector3(height(0), height(1)-height(0), radius(0)-radius(1)) },
    },
    vertexShader: `
      uniform float time, scale, arrival, top;
      uniform vec3 fir;
      varying vec3 tint;
      varying float rays;
      void main() {
        float age = position.x;
        float seed = position.y;
        float phase = seed * 194.;
        float pulse = pow(.5+.5*sin(phase+time*(6.+seed*9.)), 4.);
        float power, size;
        vec3 p;
        if (position.z > 1.5) {
          float t = max(0., time-arrival);
          float angle = age*6.283185;
          float reach = (.24 + seed*.96) * (1.-exp(-3.6*t));
          p = vec3(reach*sin(angle),top + .78*reach*cos(angle)-.7*t*t,.16+.32*sin(phase));
          size = .075+.14*pulse;
          power = smoothstep(0.,.1,t)*(1.-smoothstep(.18,1.7,t))*(.6+1.5*pulse);
        } else {
          float lag = age*1.32;
          float u = clamp((time-lag)/arrival,0.,1.);
          float y = mix(.31,top,u);
          float h = clamp((y-fir.x)/fir.y,0.,1.);
          float r = (fir.z*pow(1.-h,.88)+.18)*(1.-smoothstep(.92,1.,u));
          float a = position.z*3.141593 + 14.*u - 1.1;
          float scatter = (.018+.39*age)*(.15+step(.45,seed));
          p = vec3(r*sin(a),y,r*cos(a));
          p += vec3(sin(phase),cos(phase*1.5),sin(phase*2.3))*scatter;
          p.y -= age*age*.45;
          power = smoothstep(0.,.05,time-lag)*(1.-smoothstep(0.,1.,age))
            * (1.-smoothstep(arrival,arrival+.19,time-lag));
          size = .048+.12*pulse;
          power *= .46+1.25*pulse;
          if (age == 0.) { size = .68; power *= 2.8; }
        }
        vec4 eye = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*eye;
        gl_PointSize = scale*size / -eye.z;
        rays = pulse;
        tint = mix(vec3(1.,.44,.055),vec3(1.,.97,.73),seed)*power;
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying float rays;
      void main() {
        vec2 p = abs(gl_PointCoord*2.-1.);
        float d = length(p);
        float glow = exp(-18.*d*d)+.31*exp(-4.*d)+rays*exp(-48.*min(p.x,p.y)-3.*d);
        vec3 c = tint * glow * (1.-smoothstep(.75,1.,d));
        gl_FragColor = vec4(c,min(1.,c.r));
      }`,
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 5;
  return points;
}

export class Ignition {
  constructor(tree, top, lit) {
    this.tree = tree;
    this.top = top;
    this.setLit(lit);
  }

  setLit(lit) {
    this.active = false;
    this.level = this.star = lit ? 1 : 0;
    this.flash = 0;
    this.echo = -1;
    if (this.points) this.points.visible = false;
  }

  start(reduced, now = performance.now()) {
    this.setLit(false);
    this.started = now;
    this.active = true;
    this.reduced = reduced;
    if (reduced) return 0;
    if (!this.points) {
      this.points = trails(this.top);
      this.tree.add(this.points);
    }
    this.points.visible = true;
    return arrival;
  }

  update(now, scale) {
    if (!this.active) return;
    const t = Math.max(0, (now-this.started)/1000);
    if (this.reduced) {
      if (t >= .55) return this.setLit(true);
      this.level = this.star = smooth(t, 0, .55);
      return;
    }
    const elapsed = t - arrival;
    if (elapsed >= 1.8) return this.setLit(true);
    const uniforms = this.points.material.uniforms;
    uniforms.time.value = t;
    uniforms.scale.value = scale;
    this.level = Math.min(1, (.31 + t/arrival*(this.top-.31))/5);
    this.star = smooth(elapsed, -.14, .09);
    this.flash = 1.2 * this.star * (1-smooth(elapsed, .12, 1.5));
    this.echo = elapsed > 0 ? this.top - elapsed*3.5 : -1;
  }

  dispose() {
    if (!this.points) return;
    this.tree.remove(this.points);
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}
