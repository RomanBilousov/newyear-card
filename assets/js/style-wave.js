import * as T from '../vendor/three.module.min.js';
import { height, radius } from './fir.js';

const climb = 2.9;
const startY = .25;

// Две тонкие нити обвивают ветви. Более лёгкие искры отстают от гребня,
// уходят в стороны и гаснут. У самой звезды они расходятся веером.
function makeSparks() {
  const seeds = [];
  for (let i = 0; i < 2600; i++) seeds.push(i / 2600, Math.random(), Math.random());
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(seeds, 3));
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.CustomBlending,
    blendSrc: T.OneFactor, blendDst: T.OneFactor,
    blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    uniforms: {
      time: { value: 0 }, crest: { value: 0 }, scale: { value: 1 },
      tint: { value: new T.Color() }, arrival: { value: climb },
      fir: { value: new T.Vector4(height(0), height(1)-height(0), radius(0)-radius(1), radius(1)) },
    },
    vertexShader: `
      uniform float time, crest, scale, arrival;
      uniform vec4 fir;
      uniform vec3 tint;
      varying vec3 colorOut;
      varying float rays;
      void main() {
        float seed = position.z;
        float phase = seed*193.;
        float angle = position.x*6.283185 + 1.55*time;
        float pulse = pow(.5+.5*cos(time*(5.+seed*8.)+phase), 4.);
        float age = fract(position.y + time*(.72+.65*seed));
        float lane = step(.72,seed);
        float fade = smoothstep(0.,.18,time);
        float size;
        vec3 p;
        if (seed > .93) {
          float t = max(0.,time-arrival);
          float reach = (.18+.58*position.y)*(1.-exp(-4.*t));
          p = vec3(reach*cos(angle),crest+reach*sin(angle)-.45*t*t,.16*cos(phase));
          fade *= smoothstep(0.,.08,t)*(1.-smoothstep(.16,1.05,t));
          size = .075 + .1*pulse;
        } else {
          float roll = .14*sin(2.*angle-4.*time) + .05*sin(5.*angle+time);
          float y = crest + roll + (lane-.5)*.13;
          if (seed < .46) {
            y += (.27+.22*cos(phase))*(.5-age) - .82*age*age;
            fade *= smoothstep(0.,.12,age)*(1.-smoothstep(.5,1.,age));
            size = .044 + .16*pulse;
          } else {
            y += (position.y-.5)*.054;
            size = .034 + .04*pulse;
          }
          float h = clamp((y-fir.x)/fir.y,0.,1.);
          float r = fir.z*pow(1.-h,.88)+fir.w+.08;
          if (seed < .46) r += age*(.12+.49*position.y);
          p = vec3(r*sin(angle),y,r*cos(angle));
          fade *= (1.-.58*h*h)*(1.-smoothstep(arrival-.25,arrival+.12,time));
          fade *= mix(.44,1.,smoothstep(-.2,.3,p.z));
        }
        vec4 eye = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*eye;
        gl_PointSize = scale*size / -eye.z;
        rays = pulse;
        vec3 hue = mix(vec3(1.,.57,.12),tint,step(.5,fract(phase)));
        colorOut = mix(hue,vec3(1.,.97,.84),.48*pulse)*fade*(.5+1.38*pulse);
      }`,
    fragmentShader: `
      varying vec3 colorOut;
      varying float rays;
      void main() {
        vec2 p = abs(gl_PointCoord*2.-1.);
        float r = length(p);
        float glow = exp(-19.*r*r) + .24*exp(-4.*r);
        glow += rays*exp(-38.*min(p.x,p.y)-2.6*r);
        vec3 c = colorOut * glow * (1.-smoothstep(.74,1.,r));
        gl_FragColor = vec4(c,min(1.,max(c.r,max(c.g,c.b))));
      }`,
  });
  const cloud = new T.Points(geometry, material);
  cloud.frustumCulled = false;
  cloud.renderOrder = 5;
  return cloud;
}

export class StyleWave {
  constructor(tree, balls, lights, extras, topperY) {
    this.tree = tree;
    this.balls = balls;
    this.lights = lights;
    this.extras = extras;
    this.topperY = topperY;
    this.bulbs = lights.geometry.attributes.bulbColor;
    this.color = new T.Color();
    this.active = false;
    this.shine = 0;
  }

  change(palette, reduced, now = performance.now()) {
    const first = !this.palette;
    this.previous = this.palette;
    this.palette = palette;
    this.colors = palette.colors.map(hex => new T.Color(hex));
    this.tints = palette.tints.map(hex => new T.Color(hex));
    if (first) {
      this.finish();
      return;
    }

    // При быстром переключении продолжаем с видимых оттенков каждого яруса.
    this.fromBalls ??= new Float32Array(this.balls.instanceColor.array.length);
    this.fromLights ??= new Float32Array(this.bulbs.array.length);
    this.fromBalls.set(this.balls.instanceColor.array);
    this.fromLights.set(this.bulbs.array);
    for (const extra of this.extras) extra.from.copy(extra.mat.color);
    this.lights.material.uniforms.crest.value = -1;
    this.active = true;
    this.started = now;
    this.reduced = reduced;
    this.shine = 0;
    if (!reduced) {
      if (!this.cloud) {
        this.cloud = makeSparks();
        this.tree.add(this.cloud);
      }
      this.cloud.material.uniforms.tint.value.copy(this.tints[0]);
    }
    if (this.cloud) this.cloud.visible = !reduced;
    return reduced ? 0 : climb;
  }

  paint(crest, blend) {
    const mix = y => blend ?? T.MathUtils.smoothstep(crest-y, -.18, .24);
    const color = this.color;
    for (let i = 0; i < this.balls.count; i++) {
      const target = this.colors[i % this.colors.length];
      const y = this.balls.instanceMatrix.array[i * 16 + 13]; // Перенос по Y в матрице 4×4.
      if (blend === 1) color.copy(target);
      else color.fromArray(this.fromBalls, i*3).lerp(target, mix(y));
      this.balls.setColorAt(i, color);
    }
    this.balls.instanceColor.needsUpdate = true;
    const positions = this.lights.geometry.attributes.position;
    for (let i = 0; i < this.bulbs.count; i++) {
      const target = this.tints[i % this.tints.length];
      if (blend === 1) color.copy(target);
      else color.fromArray(this.fromLights, i*3).lerp(target, mix(positions.getY(i)));
      this.bulbs.setXYZ(i, color.r, color.g, color.b);
    }
    this.bulbs.needsUpdate = true;
    for (const [i, extra] of this.extras.entries()) {
      const target = this.colors[i % this.colors.length];
      if (blend === 1) color.copy(target);
      else color.copy(extra.from).lerp(target, mix(extra.grp.position.y));
      extra.mat.color.copy(color);
      extra.mat.emissive.copy(color);
      extra.halo.material.color.copy(color);
    }
  }

  update(now, scale) {
    if (!this.active) return;
    const t = Math.max(0, (now-this.started)/1000);
    if (this.reduced) {
      if (t >= .45) return this.finish();
      this.paint(-1, T.MathUtils.smoothstep(t, 0, .45));
      return;
    }
    if (t >= climb + 1.1) return this.finish();
    const crest = T.MathUtils.lerp(startY, this.topperY, Math.min(1,t/climb));
    this.paint(crest, t >= climb ? 1 : undefined);
    this.lights.material.uniforms.crest.value = crest;
    const uniforms = this.cloud.material.uniforms;
    uniforms.time.value = t;
    uniforms.crest.value = crest;
    uniforms.scale.value = scale;
    this.shine = T.MathUtils.smoothstep(t, climb-.18, climb+.04)
      * (1-T.MathUtils.smoothstep(t, climb+.1, climb+1.1));
  }

  finish() {
    this.active = false;
    this.shine = 0;
    if (this.cloud) this.cloud.visible = false;
    this.lights.material.uniforms.crest.value = -1;
    this.paint(-1, 1);
  }

  dispose() {
    if (!this.cloud) return;
    this.tree.remove(this.cloud);
    this.cloud.material.dispose();
    this.cloud.geometry.dispose();
  }
}
