import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group, PerspectiveCamera, Scene } from '../assets/vendor/three.module.min.js';
import { GiftReveal } from '../assets/js/gift-reveal.js';

function setup() {
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, .1, 120);
  camera.position.z = 8;
  camera.updateMatrixWorld();
  const gift = new Group();
  gift.userData = { w: .4, h: .35, d: .36 };
  const lid = new Group();
  lid.name = 'lid';
  gift.add(lid);
  scene.add(gift);
  let count = 0;
  const reveal = new GiftReveal(scene, null, () => count++);
  const update = now => reveal.update(now, camera, 375, 812, 2);
  return { gift, reveal, update, predictions: () => count };
}

test('Открывается выбранная коробка. Повторный залп не создаёт второй подарок', () => {
  const { gift, reveal, update, predictions } = setup();
  const initial = reveal.stage.children.length;
  reveal.open(gift, false, 0);
  update(640);
  assert.equal(gift.visible, false);
  assert.equal(reveal.lid.position.x, 0);
  update(940);
  assert.ok(reveal.lid.position.y > gift.userData.h/2);
  assert.ok(reveal.sparks.visible);
  assert.equal(predictions(), 0);
  update(1200);
  update(1400);
  assert.equal(predictions(), 1);
  reveal.repeat(1500);
  assert.equal(predictions(), 2);
  assert.equal(reveal.stage.children.length, initial + 1);
  reveal.close(1800);
  update(2700);
  assert.equal(gift.visible, true);
  assert.equal(reveal.stage.children.length, initial);
  reveal.dispose();
});

test('Отмена не выдаёт предсказание. В режиме сокращения движения оно появляется сразу', () => {
  const { gift, reveal, update, predictions } = setup();
  reveal.open(gift, false, 0);
  reveal.close(700);
  update(1300);
  assert.equal(predictions(), 0);
  reveal.open(gift, true, 1350);
  update(1350);
  assert.ok(reveal.lid.position.x > 0);
  assert.equal(reveal.sparks.visible, false);
  assert.equal(predictions(), 1);
  reveal.close();
  assert.equal(gift.visible, true);
  reveal.dispose();
});
