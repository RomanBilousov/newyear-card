import * as T from '../vendor/three.module.min.js';
import { height, radius } from './fir.js';

// Ядро, лучи и ореол лампочки рисуются вместе, без отдельного объекта на каждую искру.
export function garland(random) {
  const positions = [], phases = [];
  for (let i = 0; i < 860; i++) {
    const h = 0.018 + 0.937 * (1 - Math.sqrt(random()));
    const a = i * 2.4;
    const r = radius(h) * (0.83 + 0.16 * random());
    const y = height(h) + 0.05 * Math.cos(5 * a);
    positions.push(Math.sin(a) * r, y, Math.cos(a) * r);
    phases.push(random() * 32);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('phase', new T.Float32BufferAttribute(phases, 1));
  geo.setAttribute('bulbColor', new T.BufferAttribute(new Float32Array(phases.length*3), 3).setUsage(T.DynamicDrawUsage));
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor,
    blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    uniforms: {
      echo: { value: -1 }, fade: { value: 0 }, time: { value: 0 }, wave: { value: 0 }, scale: { value: 1 },
      crest: { value: -1 },
      beats: { value: new Float32Array(3).fill(-2) }, finale: { value: 0 },
    },
    vertexShader: `
      uniform float time, wave, scale, echo, crest, fade;
      uniform float beats[3], finale;
      attribute vec3 bulbColor;
      varying vec3 tint;
      attribute float phase;
      varying float power, flare;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * eye;
        flare = step(28., phase);
        float flicker = .84 + .16 * sin(phase + time * (1.2 + .04 * phase));
        float front = wave-position.y+.15*sin(phase);
        float lit = max(fade, smoothstep(-.12,.27,front));
        float style = 1.-smoothstep(0.,.36,abs(crest-position.y));
        float glint = max(style, 1.-smoothstep(0.,.52,abs(echo-position.y)));
        float music = 0.;
        for (int i = 0; i < 3; i++) {
          float d = abs(beats[i] - position.y - .18*sin(phase));
          music = max(music,1.-smoothstep(0.,.53,d));
        }
        glint = max(glint, max(music*.67, finale));
        power = 1.25 * max(max(lit,style),finale) * flicker;
        tint = mix(bulbColor,vec3(1.,.82,.47),.7*glint);
        power *= 1.+1.1*glint;
        gl_PointSize = (1.+.38*glint) * scale * (.105 + .18 * fract(phase) + .17 * flare) / -eye.z;
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying float power, flare;
      void main() {
        vec2 p = abs(gl_PointCoord * 2. - 1.);
        float r = length(p);
        float glow = exp(-5. * r) + 1.6 * exp(-15. * r);
        float rays = flare * exp(-65. * min(p.x, p.y) - 4. * r);
        vec3 light = tint * (glow + rays) + vec3(1., .91, .67) * exp(-230. * r * r);
        gl_FragColor = vec4(light * power, 1. - smoothstep(.72, 1., r));
      }`,
  });
  return new T.Points(geo, mat);
}

export function topper() {
  const vertices = [];
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * i / 8;
    const r = i % 2 ? 0.15 : i % 4 ? 0.24 : 0.32;
    for (const side of [-1, 1]) {
      const b = a + side * Math.PI / 16;
      vertices.push(0, 0, 0.09, r * Math.sin(a), r * Math.cos(a), 0,
        0.066 * Math.sin(b), 0.066 * Math.cos(b), 0.01);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return new T.Mesh(geometry, new T.MeshStandardMaterial({
    color: 0xffce75, emissive: 0xff9629, roughness: 0.23, metalness: 0.8, side: T.DoubleSide,
  }));
}
