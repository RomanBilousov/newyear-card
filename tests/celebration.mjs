import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from '../assets/vendor/three.module.min.js';
import { remaining, shapes } from '../assets/js/celebration.js';
import { Snowstorm } from '../assets/js/snowstorm.js';
import { WinterScene } from '../assets/js/tree-scene.js';
import { getHoliday, LANGS, ROLES } from '../assets/js/holidays.js';

test('Часы считают до местной полуночи и не уходят в минус', () => {
  const midnight = new Date(2027, 0, 1).getTime();
  assert.deepEqual(remaining(midnight - 90061000), { seconds: 90061, days: 1, clock: '01:01:01' });
  assert.equal(remaining(midnight - 1).clock, '00:00:01');
  for (const time of [midnight, midnight + 86400000]) {
    assert.deepEqual(remaining(time), { seconds: 0, days: 0, clock: '00:00:00' });
  }
});

test('Каждая звезда доступна и связана с остальными в каждой из трёх фигур', () => {
  assert.equal(shapes.length, 3);
  for (const { points, edges } of shapes) {
    const connected = new Set([0]);
    for (let i = 0; i < points.length; i++) {
      for (const [a, b] of edges) {
        if (connected.has(a)) connected.add(b);
        if (connected.has(b)) connected.add(a);
      }
      assert.ok(points[i].every((value) => value >= 0 && value <= 100));
    }
    assert.deepEqual(connected, new Set(points.keys()));
  }
  for (const { id } of LANGS) {
    const ui = getHoliday('ny27').ui[id];
    assert.equal(ui.shapes.length, shapes.length);
    for (const role of ROLES) assert.ok(ui.wishes[role.id].length > 0);
  }
});

test('До финала нужны девять разных коробок, повторное предсказание не считается', () => {
  const s = Object.create(WinterScene.prototype);
  s.giftBoxes = Array.from({ length: 9 }, () => ({}));
  s.opened = new Set();
  s.reveal = {};
  for (let i = 0; i < 9; i++) {
    s.reveal.gift = s.giftBoxes[i];
    s.collectGift();
    s.collectGift();
    assert.equal(s.opened.size, i + 1);
    assert.equal(s.pendingFinale, i === 8);
  }
  s.pendingFinale = false;
  s.collectGift();
  assert.equal(s.pendingFinale, false);
});

test('Золотая метель не перекрашивает обычную и учитывает сокращение движения', () => {
  const storm = new Snowstorm(new Scene());
  storm.start(false, 0, true);
  assert.equal(storm.cloud.material.uniforms.gold.value, 1);
  assert.ok(storm.update(4000, 1000) > 0);
  storm.update(8000, 1000);
  storm.start(false, 8200);
  assert.equal(storm.cloud.material.uniforms.gold.value, 0);
  storm.stop();
  storm.start(true, 10000, true);
  assert.equal(storm.update(11500, 1000), 0);
  storm.dispose();
});
