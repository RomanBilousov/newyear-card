import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from '../assets/vendor/three.module.min.js';
import { garland } from '../assets/js/lights.js';
import { StyleWave } from '../assets/js/style-wave.js';

const gold = { colors: [0xffcc44], tints: [0xffcc00] };
const green = { colors: [0x00ff7f], tints: [0x62ff95] };
const ice = { colors: [0x88ccff], tints: [0x9988ff] };

function setup() {
  const tree = new T.Group();
  const balls = new T.InstancedMesh(new T.SphereGeometry(), new T.MeshBasicMaterial(), 2);
  const lights = garland(() => .5);
  const extras = [];
  for (const [i, y] of [.6, 3.9].entries()) {
    balls.setMatrixAt(i, new T.Matrix4().makeTranslation(.1, y, .1));
    lights.geometry.attributes.position.setY(i, y);
    const grp = new T.Group();
    grp.position.y = y;
    extras.push({ grp, mat: new T.MeshStandardMaterial(), halo: new T.Sprite(), from: new T.Color() });
  }
  const wave = new StyleWave(tree, balls, lights, extras, 4.46);
  wave.change(gold, false, 0);
  const sample = i => [
    new T.Color().fromBufferAttribute(balls.instanceColor, i).getHex(),
    new T.Color().fromBufferAttribute(lights.geometry.attributes.bulbColor, i).getHex(),
    extras[i].mat.color.getHex(), extras[i].mat.emissive.getHex(), extras[i].halo.material.color.getHex(),
  ];
  return { tree, wave, sample };
}

function expected({ colors: [ball], tints: [light] }) {
  return [ball, light, ball, ball, ball];
}

test('Игрушки, лампочки и добавленные шарики с ореолами перекрашиваются снизу вверх', () => {
  const { tree, wave, sample } = setup();
  assert.equal(tree.children.length, 0);
  assert.deepEqual(sample(0), expected(gold));
  const climb = wave.change(green, false, 0);
  wave.update(1400, 900);
  assert.deepEqual(sample(0), expected(green));
  assert.deepEqual(sample(1), expected(gold));
  assert.equal(wave.shine, 0);
  wave.update(climb * 1000 + 50, 900);
  assert.deepEqual(sample(1), expected(green));
  assert.ok(wave.shine > .9);
  wave.update(5000, 900);
  assert.equal(wave.shine, 0);
  assert.equal(wave.cloud.visible, false);
  wave.dispose();
  assert.equal(tree.children.length, 0);
});

test('Быстрая смена сохраняет текущие цвета, завершение оставляет последнюю палитру', () => {
  const { tree, wave, sample } = setup();
  wave.change(green, false, 0);
  wave.update(250, 700);
  const middle = sample(0);
  assert.notDeepEqual(middle, expected(gold));
  assert.notDeepEqual(middle, expected(green));
  wave.change(ice, false, 250);
  wave.update(250, 700);
  assert.equal(tree.children.length, 1);
  assert.deepEqual(sample(0), middle);
  assert.deepEqual(sample(1), expected(gold));
  wave.finish();
  assert.equal(wave.active, false);
  assert.deepEqual(sample(0), expected(ice));
  assert.deepEqual(sample(1), expected(ice));
  wave.dispose();
});

test('При сокращении движения цвета плавно меняются одновременно без искр и вспышки', () => {
  const { tree, wave, sample } = setup();
  assert.equal(wave.change(ice, true, 0), 0);
  wave.update(225, 900);
  assert.deepEqual(sample(0), sample(1));
  assert.notDeepEqual(sample(0), expected(gold));
  assert.equal(wave.shine, 0);
  assert.equal(tree.children.length, 0);
  wave.update(500, 900);
  assert.deepEqual(sample(1), expected(ice));
  assert.equal(wave.active, false);
});
