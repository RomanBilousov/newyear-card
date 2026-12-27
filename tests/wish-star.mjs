import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Scene } from '../assets/vendor/three.module.min.js';
import { WishStar } from '../assets/js/wish-star.js';

test('Звезда оставляет след и запускается повторно без второго облака искр', () => {
  const scene = new Scene();
  const star = new WishStar(scene);
  const desktop = { width: 1440, height: 900 };
  const portrait = { width: 375, height: 812 };
  const flight = star.launch(false, 0);
  const [cloud] = scene.children;
  star.update(flight * 1000 + 500, desktop, { x: .376, y: .72 });
  assert.equal(cloud.material.uniforms.target.value.x, (1+.376)/2);
  assert.ok(star.shine > 0);
  assert.equal(cloud.visible, true);
  star.launch(false, 5000);
  star.update(5250, portrait, { x: 0, y: .6 });
  assert.equal(star.shine, 0);
  assert.deepEqual(cloud.material.uniforms.target.value.toArray(), [.5, .2]);
  assert.equal(scene.children.length, 1);
  assert.equal(cloud.material.uniforms.time.value, .25);
  assert.deepEqual(cloud.material.uniforms.viewport.value.toArray(), [375, 812]);
  star.update(13000, portrait, { x: 0, y: .6 });
  assert.equal(cloud.visible, false);
  star.dispose();
  assert.equal(scene.children.length, 0);
});

test('При сокращении движения остаётся одна неподвижная звезда', () => {
  const scene = new Scene();
  const star = new WishStar(scene);
  assert.equal(star.launch(true, 0), 0);
  assert.equal(scene.children[0].geometry.drawRange.count, 1);
  assert.equal(star.update(600, { width: 375, height: 812 }, { x: 0, y: .6 }), undefined);
  assert.equal(star.turn, 0);
  assert.ok(star.shine > 0);
  star.stop();
  assert.equal(scene.children[0].visible, false);
  star.dispose();
});

test('Ёлка делает один оборот после встречи звёзд при разной частоте кадров', () => {
  const star = new WishStar(new Scene());
  for (const step of [16, 100, 311]) {
    const flight = star.launch(false, 0) * 1000;
    let angle = 0;
    for (let ms = 0; ms < 8300; ms += step) {
      const delta = star.update(ms, { width: 1440, height: 900 }, { x: .376, y: .7 });
      if (ms < flight) {
        assert.equal(delta, undefined);
        assert.equal(star.shine, 0);
      }
      angle += delta ?? 0;
    }
    assert.ok(Math.abs(angle - 2*Math.PI) < 1e-8);
    assert.equal(star.shine, 0);
  }
  star.dispose();
});
