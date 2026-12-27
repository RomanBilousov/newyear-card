import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Scene } from '../assets/vendor/three.module.min.js';
import { Snowstorm } from '../assets/js/snowstorm.js';

test('Метель не наслаивается, стихает и запускается снова с тем же облаком', () => {
  const scene = new Scene();
  const storm = new Snowstorm(scene);
  assert.equal(scene.children.length, 0);
  assert.equal(storm.start(false, 0), 8);
  const [cloud] = scene.children;
  storm.update(2000, 1000);
  assert.equal(cloud.material.uniforms.strength.value, 1);
  assert.equal(storm.start(false, 2500), 0);
  storm.update(7100, 1000);
  const strength = cloud.material.uniforms.strength.value;
  assert.ok(strength > 0 && strength < 1);
  storm.update(8000, 1000);
  assert.equal(cloud.visible, false);
  assert.equal(storm.start(false, 9000), 8);
  assert.equal(scene.children.length, 1);
  assert.equal(scene.children[0], cloud);
  storm.dispose();
  assert.equal(scene.children.length, 0);
});

test('При сокращённом движении снег падает три секунды без вихря', () => {
  const scene = new Scene();
  const storm = new Snowstorm(scene);
  storm.start(false, 0);
  storm.stop();
  assert.equal(storm.start(true, 200), 3);
  const [cloud] = scene.children;
  assert.equal(cloud.material.uniforms.reduced.value, 1);
  assert.ok(cloud.geometry.drawRange.count < cloud.geometry.attributes.position.count);
  storm.update(3200, 900);
  assert.equal(cloud.visible, false);
  storm.dispose();
});

test('Оборот и сияние заканчиваются вместе со снегом при разной частоте кадров', () => {
  const storm = new Snowstorm(new Scene());
  for (const step of [8, 33, 127]) {
    storm.start(false, 0);
    let angle = 0;
    for (let ms = 0; ms < 8000; ms += step) {
      angle += storm.update(ms, 1000);
      if (ms > 2000 && ms < 4000) assert.ok(storm.shine > .5);
    }
    angle += storm.update(8000, 1000);
    assert.ok(Math.abs(angle - 2*Math.PI) < .000001);
    assert.equal(storm.shine, 0);
  }
  storm.start(true, 0);
  assert.equal(storm.update(1500, 1000), 0);
  assert.equal(storm.update(3000, 1000), 0);
  storm.dispose();
});
