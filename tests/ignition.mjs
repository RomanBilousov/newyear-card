import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group } from '../assets/vendor/three.module.min.js';
import { Ignition } from '../assets/js/ignition.js';

test('До нажатия огни погашены. Звезда вспыхивает после подъёма искр и остаётся гореть', () => {
  const tree = new Group();
  const lights = new Ignition(tree, 4.46, false);
  assert.equal(lights.level, 0);
  assert.equal(lights.star, 0);
  assert.equal(tree.children.length, 0);
  const arrival = lights.start(false, 100) * 1000 + 100;
  lights.update(1550, 1200);
  assert.ok(lights.level > .3 && lights.level < .6);
  assert.equal(lights.star, 0);
  assert.equal(lights.flash, 0);
  assert.equal(lights.points.visible, true);
  lights.update(arrival + 100, 1200);
  assert.equal(lights.star, 1);
  assert.ok(lights.flash >= 1);
  const echo = lights.echo;
  lights.update(arrival + 900, 1200);
  assert.ok(lights.echo < echo);
  lights.update(arrival + 1900, 1200);
  assert.equal(lights.star, 1);
  assert.equal(lights.level, 1);
  assert.equal(lights.flash, 0);
  assert.equal(lights.points.visible, false);
  lights.dispose();
  assert.equal(tree.children.length, 0);
});

test('Переключение превью отменяет переход и не создаёт повторных облаков', () => {
  const tree = new Group();
  const lights = new Ignition(tree, 4.46, true);
  assert.equal(lights.level, 1);
  lights.setLit(false);
  lights.start(false, 0);
  lights.update(600, 900);
  lights.setLit(false);
  lights.update(4000, 900);
  assert.equal(lights.level, 0);
  assert.equal(lights.points.visible, false);
  lights.start(false, 5000);
  assert.equal(tree.children.length, 1);
  lights.setLit(true);
  assert.equal(lights.level, 1);
  assert.equal(lights.star, 1);
  assert.equal(lights.points.visible, false);
  lights.dispose();
});

test('При сокращении движения огни и звезда плавно загораются вместе без искр', () => {
  const tree = new Group();
  const lights = new Ignition(tree, 4.46, false);
  assert.equal(lights.start(true, 0), 0);
  lights.update(250, 1200);
  assert.ok(lights.level > 0 && lights.level < 1);
  assert.equal(lights.level, lights.star);
  assert.equal(lights.flash, 0);
  assert.equal(tree.children.length, 0);
  lights.update(600, 1200);
  assert.equal(lights.level, 1);
  assert.equal(lights.star, 1);
});
