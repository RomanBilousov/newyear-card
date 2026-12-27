import * as T from '../vendor/three.module.min.js';
import { height, radius } from './fir.js';

export const ballRadius = .115;
const level = y => T.MathUtils.clamp((y - height(0)) / (height(1) - height(0)), 0, 1);

// Ветка — изогнутая плоскость с прозрачными краями. Берём точку на стержне
// побега между двумя последними рядами вершин, чуть ниже кончика хвои.
export class OrnamentMounts {
  constructor(needles) {
    const vertices = needles.geometry.attributes.position;
    const center = i => new T.Vector3().fromBufferAttribute(vertices, i)
      .lerp(new T.Vector3().fromBufferAttribute(vertices, i + 1), .5);
    const stem = center(0).lerp(center(2), .52);
    const matrix = new T.Matrix4();
    this.mounts = [];
    this.occupied = [];
    for (let i = 0; i < needles.count; i++) {
      needles.getMatrixAt(i, matrix);
      const point = stem.clone().applyMatrix4(matrix);
      if (point.y < .6 || point.y > 3.96) continue;
      this.mounts.push(point);
    }
  }

  // Входная точка задаёт желаемое положение игрушки в координатах кроны.
  place(target, size = 1, stretch = 1) {
    const h = level(target.y);
    const scale = size * (1 - .34 * h);
    const extent = ballRadius * stretch * scale;
    const drop = extent + .016 * scale; // Ветка проходит сквозь колпачок.
    const aim = target.clone();
    const radial = Math.hypot(aim.x, aim.z);
    if (radial) {
      const k = radius(h) / radial;
      aim.x *= k;
      aim.z *= k;
    }
    aim.y += drop;

    let best = Infinity, position;
    const candidate = new T.Vector3();
    for (const point of this.mounts) {
      const score = point.distanceToSquared(aim);
      if (score >= best) continue;
      candidate.copy(point);
      candidate.y -= drop;
      const r = Math.hypot(point.x, point.z);
      const limit = radius(level(candidate.y));
      if (r > limit * .99 || r < limit * .80) continue;
      if (this.occupied.some(other =>
        candidate.distanceToSquared(other.position) < (extent + other.extent + .012) ** 2)) continue;
      position = candidate.clone();
      best = score;
    }
    if (!position) return;
    this.occupied.push({ position, extent });
    return { position, scale, drop };
  }
}
