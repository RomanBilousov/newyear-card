import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from '../assets/vendor/three.module.min.js';
import { OrnamentMounts } from '../assets/js/ornament-mounts.js';
import { height, radius } from '../assets/js/fir.js';

function crown() {
  const geometry = new T.PlaneGeometry(1, 1, 1, 4);
  const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial(), 5);
  // Три места на кроне и две слишком длинные ветки за её пределами.
  const points = [[0, 3.65, .34], [.25, 3.65, .22], [0, 1, 1.32], [0, 3.65, .62], [0, 1, 1.75]];
  points.forEach(([x,y,z], i) => {
    mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y-.37, z));
  });
  return new OrnamentMounts(mesh);
}

test('Касание за краем хвои оставляет крепление на ветке, верхние шары меньше', () => {
  const mounts = crown();
  const top = mounts.place(new T.Vector3(0, 3.55, .62));
  const low = mounts.place(new T.Vector3(0, .87, 1.75));
  assert.ok(top.scale < low.scale);
  for (const { position, drop } of [top, low]) {
    const h = (position.y - height(0)) / (height(1) - height(0));
    assert.ok(Math.hypot(position.x, position.z) < radius(h));
    const cap = position.clone();
    cap.y += drop;
    assert.ok(mounts.mounts.some(p => p.distanceTo(cap) < 1e-6));
  }
});

test('Повторное касание занимает соседнюю ветку и учитывает размер вытянутой игрушки', () => {
  const mounts = crown();
  const tap = new T.Vector3(0, 3.55, .34);
  const first = mounts.place(tap, 1, 1.48);
  const second = mounts.place(tap);
  assert.ok(first.drop > second.drop);
  assert.ok(first.position.distanceTo(second.position) > first.drop + second.drop);
  assert.ok(mounts.place(tap));
  assert.equal(mounts.place(tap), undefined);
});
