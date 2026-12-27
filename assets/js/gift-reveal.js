import * as T from '../vendor/three.module.min.js';

const ease = T.MathUtils.smootherstep;
const mix = T.MathUtils.lerp;
const lift = .68;
const reveal = 1.16;

function fountain() {
  const seeds = Float32Array.from({ length: 640 * 3 }, Math.random);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(seeds, 3));
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, scale: { value: 1 }, fade: { value: 1 } },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      uniform float time, scale, fade;
      varying float power;
      varying vec3 tint;
      void main() {
        // Первый залп расходится веером, редкие искры поднимаются до закрытия.
        float seed = position.z;
        bool ember = seed < .30;
        float t = time - position.y * (ember ? 2.6 : .18 + .61*fract(seed*87.));
        float age = ember ? mod(t,2.6)/2.6 : t/(1.2+seed);
        float a = position.x * 6.28318;
        float spread = (.14 + age * (ember ? 1.65 : 3.8)) * sqrt(fract(position.y*93.));
        float y = age * (ember ? 2.8 : (1.7 + 5.2*seed) - 3.55*age);
        vec3 p = vec3(cos(a)*spread + .18*sin(age*9.+a)*age, y, sin(a)*spread*.34);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
        float pulse = pow(.5+.5*cos(41.*seed+time*(6.+a)),4.);
        power = fade * (.47 + 1.25*pulse) * (1.-smoothstep(.48,1.,age));
        if (t<0. || power<.01) gl_Position = vec4(2.,2.,2.,1.);
        gl_PointSize = scale * (5. + 10.*seed + 14.*pulse);
        tint = mix(vec3(1.,.48,.045), vec3(1.,1.,.83),position.y);
      }`,
    fragmentShader: `
      varying float power;
      varying vec3 tint;
      void main() {
        vec2 p = abs(2.*gl_PointCoord - 1.);
        float r = length(p);
        float rays = exp(-32.*min(p.x,p.y)-3.*r);
        gl_FragColor = vec4(tint, power*(exp(-24.*r*r)+rays)*(1.-smoothstep(.75,1.,r)));
      }`,
  });
  const sparks = new T.Points(geometry, material);
  sparks.frustumCulled = false;
  sparks.renderOrder = 2;
  return sparks;
}

// Отдельная камера позволяет поднести выбранную коробку к зрителю при любом
// масштабе ёлки. Копия использует геометрию и материалы оригинала.
export class GiftReveal {
  constructor(scene, glowTex, onReveal) {
    this.onReveal = onReveal;
    this.stage = new T.Scene();
    this.stage.environment = scene.environment;
    this.stage.environmentIntensity = 1.7;
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
    this.camera.position.z = 2000;
    const key = new T.DirectionalLight(0xffefc9, 2.6);
    key.position.set(-3, 5, 4);
    this.shade = new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({
      color: 0x030918, transparent: true, depthWrite: false, toneMapped: false,
    }));
    this.shade.position.z = -1000;
    this.shade.renderOrder = -1;
    this.glow = new T.Sprite(new T.SpriteMaterial({
      map: glowTex, color: 0xffbd47, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
    }));
    this.glow.renderOrder = 1;
    this.sparks = fountain();
    this.stage.add(key, new T.HemisphereLight(0xfff7ef, 0x9487a9, 1.4), this.shade, this.glow, this.sparks);
    this.source = new T.Vector3();
  }

  open(gift, reduced, now = performance.now()) {
    if (this.gift) this.finish();
    this.gift = gift;
    this.box = gift.clone();
    this.lid = this.box.getObjectByName('lid');
    gift.visible = false;
    this.stage.add(this.box);
    this.reduced = reduced;
    this.start = now;
    this.burst = now + lift * 1000;
    this.revealed = false;
    this.closing = null;
    return reduced ? 0 : lift;
  }

  repeat(now = performance.now()) {
    if (!this.gift || !this.revealed || this.closing !== null) return;
    this.burst = now;
    this.onReveal?.();
  }

  close(now = performance.now()) {
    if (!this.gift || this.closing !== null) return;
    if (this.reduced) return this.finish();
    this.closing = now;
  }

  finish() {
    if (!this.gift) return;
    this.gift.visible = true;
    this.stage.remove(this.box);
    this.gift = this.box = this.lid = null;
  }

  update(now, camera, width, height, pixelRatio) {
    const t = this.reduced ? 2 : Math.max(0, ((this.closing ?? now) - this.start)/1000);
    const back = this.closing === null ? 0 : (now - this.closing)/1000;
    if (back >= .8) return this.finish();
    const zoom = ease(t, 0, .7) * (1 - ease(back, .21, .8));
    const open = ease(t, lift, 1.12) * (1 - ease(back, 0, .38));
    const { w, h, d } = this.gift.userData;
    const size = Math.min(height * .229, width * .30);
    const source = this.gift.getWorldPosition(this.source).applyMatrix4(camera.matrixWorldInverse);
    const scale = height * camera.projectionMatrix.elements[5] / (-2 * source.z);
    source.applyMatrix4(camera.projectionMatrix);
    this.camera.left = -width/2;
    this.camera.right = width/2;
    this.camera.top = height/2;
    this.camera.bottom = -height/2;
    this.camera.updateProjectionMatrix();
    this.shade.scale.set(width, height, 1);
    this.shade.material.opacity = .69 * zoom;
    this.box.scale.setScalar(mix(scale, size / Math.max(w,h,d), zoom));
    this.box.position.set(mix(source.x*width/2, -size*.11, zoom), mix(source.y*height/2, -height*.2, zoom), 0);
    const yaw = this.gift.rotation.y + this.gift.parent.rotation.y;
    this.box.rotation.set(mix(-camera.rotation.x, .34, zoom),
      mix(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -.34, zoom), 0);
    const drift = this.reduced ? 0 : Math.sin(t * 2.7) * .032;
    this.lid.position.set(w*.94*open, h/2 + w*(.14 + drift + 1.17*(1-open))*open, -.32*d*open);
    this.lid.rotation.set(-.43*open, .27*open, (-.48+drift)*open);

    const time = this.reduced ? 2 : (now - this.burst)/1000;
    const light = this.glow;
    const rim = w * this.box.scale.x;
    light.position.copy(this.box.position);
    light.position.y += (h/2 - .035) * this.box.scale.x;
    this.sparks.position.copy(light.position);
    this.sparks.scale.setScalar(size);
    light.position.z = rim*.55;
    light.scale.set(rim*2.2, rim*1.16, 1);
    light.material.opacity = open * (.82 + .6 * Math.exp(-((time - .34)**2)*12) + drift*3);
    this.sparks.visible = !this.reduced && open > 0;
    const uniforms = this.sparks.material.uniforms;
    uniforms.time.value = time;
    uniforms.scale.value = pixelRatio * Math.min(1.4, size / 155);
    uniforms.fade.value = Math.min(1,open*4);
    if (!this.revealed && this.closing === null && t >= reveal) {
      this.revealed = true;
      this.onReveal?.();
    }
  }

  render(renderer, camera, state, now) {
    if (!this.gift) return;
    this.update(now, camera, state.cssWidth, state.cssHeight, renderer.getPixelRatio());
    if (!this.gift) return;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(this.stage, this.camera);
    renderer.autoClear = true;
  }

  dispose() {
    this.finish();
    this.shade.geometry.dispose();
    this.shade.material.dispose();
    this.sparks.geometry.dispose();
    this.sparks.material.dispose();
    this.glow.material.dispose();
  }
}
