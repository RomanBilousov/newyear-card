import * as T from '../vendor/three.module.min.js';

// Одна текстура с прозрачными просветами между иглами для всей кроны.
function shootTexture(random) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.lineCap = 'round';
  function line(x, y, a, b, width, light) {
    ctx.strokeStyle = 'hsl(0 0% ' + light + '%)';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(a, b);
    ctx.stroke();
  }

  function shoot(x, y, dx, dy) {
    line(x, y, x + dx, y + dy, 6, 50);
    const length = Math.hypot(dx, dy);
    for (let i = 0; i < length; i += 2.5) {
      const t = i / length;
      const u = x + dx * t, v = y + dy * t;
      const l = (0.6 + 0.4 * random()) * (1 - 0.45 * t);
      const side = (Math.floor(i / 2.5) % 2 ? -1 : 1) * l * (22 + 28 * random());
      const end = l * (28 + 45 * random());
      line(u, v, u + (dx * end + dy * side) / length, v + (dy * end - dx * side) / length,
        1.1 + random() * 2.6, 22 + 62 * random() + 16 * t);
    }
  }
  for (let i = 0; i < 5; i++) {
    const t = i / 5;
    for (const dir of [-1, 1]) {
      shoot(256, 505 - t * 330 - random() * 14, dir * (190 - t * 98) * (0.8 + random() * 0.2), -125);
    }
  }
  shoot(256, 507, 0, -452);
  return new T.CanvasTexture(canvas);
}

export const radius = h => 1.52 * (1 - h) ** 0.88 + 0.045;
export const height = h => 0.48 + 3.76 * h;

export function buildFir(random, frost) {
  const geometry = new T.PlaneGeometry(1, 1, 1, 4);
  const { position, uv } = geometry.attributes;
  const shades = [];
  for (let i = 0; i < position.count; i++) {
    const t = uv.getY(i);
    const light = 0.04 + 1.8 * t ** 3;
    shades.push(light, light, light);
    position.setXYZ(i, position.getX(i), -0.095 * Math.sin(Math.PI * t), t);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
  const material = new T.MeshBasicMaterial({
    side: T.DoubleSide, map: shootTexture(random), alphaTest: 0.28, vertexColors: true,
    alphaToCoverage: true, toneMapped: false,
  });
  const mesh = new T.InstancedMesh(geometry, material, 4000);
  const branch = new T.Object3D();
  const tint = new T.Color();
  const tips = new T.Color(frost ? 0x639d9f : 0x47815a);
  const ice = new T.Color(0xb4daef);
  let count = 0;
  // Каждая лапа состоит из центрального побега и боковых ответвлений.
  for (let level = 0; level < 23; level++) {
    const h = level / 23;
    const n = Math.round(8 + 25 * (1 - h));
    for (let j = 0; j < n; j++) {
      const a = 2.4 * level + (j + random() * 0.6) * 2 * Math.PI / n;
      const r = radius(h) * (0.87 + 0.27 * random());
      const y = height(h) + (random() - 0.5) * 0.17;
      const pitch = 0.18 + random() * 0.32 - 0.75 * h;
      for (let k = 0; k < 7; k++) {
        const spread = (k % 2 ? -1 : 1) * Math.ceil(k / 2) / 3;
        const start = Math.max(0, r - 0.71) * (1 - Math.abs(spread) * 0.76);
        const length = (r - start) * (1 - Math.abs(spread) * 0.26) + 0.065;
        branch.position.set(start * Math.sin(a), y + (r - start) * pitch, start * Math.cos(a));
        branch.rotation.set(pitch - random() * 0.25, a + spread * 0.68,
          random() * 2.6 - 1.3, 'YXZ');
        branch.scale.set(0.71 * length, length, length);
        branch.updateMatrix();
        mesh.setMatrixAt(count, branch.matrix);
        const lit = random();
        tint.set(frost ? 0x062335 : 0x031711).lerp(tips, lit ** 2);
        if (frost && random() < 0.17) tint.lerp(ice, 0.25 + 0.66 * random());
        tint.multiplyScalar(1 - 0.81 * Math.abs(spread));
        mesh.setColorAt(count++, tint);
      }
    }
  }
  mesh.count = count;
  return mesh;
}
