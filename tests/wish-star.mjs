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
  star.update(flight * 1000 + 500, desktop);
  assert.equal(cloud.visible, true);
  star.launch(false, 5000);
  star.update(5250, portrait);
  assert.equal(scene.children.length, 1);
  assert.equal(cloud.material.uniforms.time.value, .25);
  assert.deepEqual(cloud.material.uniforms.viewport.value.toArray(), [375, 812]);
  star.update(12000, portrait);
  assert.equal(cloud.visible, false);
  star.dispose();
  assert.equal(scene.children.length, 0);
});

test('При сокращении движения остаётся одна неподвижная звезда', () => {
  const scene = new Scene();
  const star = new WishStar(scene);
  assert.equal(star.launch(true, 0), 0);
  assert.equal(scene.children[0].geometry.drawRange.count, 1);
  star.stop();
  assert.equal(scene.children[0].visible, false);
  star.dispose();
});
