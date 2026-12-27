import * as T from '../vendor/three.module.min.js';

// Затемнение под крышкой и по краям бумаги, тиснение мелкими звёздами.
function paper(color) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#ffdb9380';
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 5; x++) {
      const u = 12 + 50 * x + 24 * (y % 2), v = 25 + 42 * y;
      ctx.fillRect(u - 1, v - 5, 2, 10);
      ctx.fillRect(u - 4, v - 1, 8, 2);
    }
  }
  const shade = ctx.createLinearGradient(0, 0, 0, 256);
  shade.addColorStop(0.13, '#000b');
  shade.addColorStop(0.17, '#0002');
  shade.addColorStop(0.55, '#0000');
  shade.addColorStop(1, '#0008');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 256, 256);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map, roughness: 0.6 });
}

function bowGeometry() {
  const geometry = new T.PlaneGeometry(1, 1, 32, 4);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const a = uv.getX(i) * Math.PI * 2;
    const edge = uv.getY(i) - 0.5;
    const outward = 0.5 - Math.cos(a) * 0.5;
    position.setXYZ(i, 0.152 * outward,
      0.066 * outward + 0.047 * Math.sin(a) + 0.02 * edge * edge,
      edge * (0.026 + 0.076 * outward));
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function gifts(warm) {
  const colors = warm ? ['#70132b', '#981f2a', '#cda573', '#530919'] :
    ['#173757', '#184555', '#af925d', '#10294b'];
  const wraps = colors.map(paper);
  const gold = new T.MeshStandardMaterial({
    color: 0xffcc6b, metalness: 0.74, roughness: 0.29, side: T.DoubleSide,
  });
  const bow = bowGeometry();
  const cube = new T.BoxGeometry();
  const parcel = (x, z, angle, w, h, d, color) => {
    const group = new T.Group();
    group.position.set(x, h / 2, z);
    group.rotation.y = angle;
    group.userData = { isGift: true, w, h, d };
    function box(width, height, depth, y, material, parent = group, x = 0, z = 0) {
      const part = new T.Mesh(cube, material);
      part.scale.set(width, height, depth);
      part.position.set(x, y, z);
      parent.add(part);
    }
    // Стенки и ленты стоят на дне. При наложении боковых граней золотой край мерцает.
    const thickness = .012;
    const body = h - .035 - thickness;
    const wallY = -h/2 + thickness + body/2;
    box(w, thickness, d, -h/2 + thickness/2, gold);
    for (const side of [-1, 1]) {
      box(w, body, thickness, wallY, wraps[color], group, 0, side*(d-thickness)/2);
      box(thickness, body, d-2*thickness, wallY, wraps[color], group, side*(w-thickness)/2);
      box(.067, body, .004, wallY, gold, group, 0, side*d/2);
      box(.004, body, .067, wallY, gold, group, side*w/2);
    }
    const lid = new T.Group();
    lid.name = 'lid';
    lid.position.y = h / 2;
    group.add(lid);
    const top = new T.MeshStandardMaterial({ color: colors[color], roughness: 0.5 });
    box(w + .016, .065, d + .016, -.026, top, lid);
    box(w + .018, .006, d + .018, -.052, gold, lid);
    box(w + .022, .072, .067, -.024, gold, lid);
    box(.067, .074, d + .022, -.023, gold, lid);
    box(.05, .04, .06, .035, gold, lid);
    for (let j = 0; j < 6; j++) {
      const loop = new T.Mesh(bow, gold);
      loop.position.y = 0.03;
      loop.rotation.y = j * Math.PI / 3;
      loop.scale.setScalar(j % 2 ? 0.8 : 1);
      lid.add(loop);
    }
    return group;
  };
  return [
    parcel(-1.12, 0.96, -0.42, 0.49, 0.35, 0.44, 1),
    parcel(-0.66, 1.24, 0.27, 0.38, 0.44, 0.37, 3),
    parcel(-0.25, 1.49, -0.14, 0.36, 0.28, 0.32, 2),
    parcel(0.67, 1.23, 0.2, 0.47, 0.37, 0.42, 0),
    parcel(1.13, 0.96, -0.3, 0.35, 0.27, 0.31, 2),
    parcel(1.31, -0.46, -0.2, 0.44, 0.41, 0.45, 1),
    parcel(-1.31, -0.52, 0.5, 0.41, 0.32, 0.37, 2),
    parcel(-0.22, -1.37, 0.32, 0.45, 0.39, 0.47, 0),
    parcel(0.28, -1.5, -0.16, 0.37, 0.32, 0.34, 1),
  ];
}
