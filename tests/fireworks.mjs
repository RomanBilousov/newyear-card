import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PerspectiveCamera, Scene } from '../assets/vendor/three.module.min.js';
import { Fireworks } from '../assets/js/fireworks.js';

function setup(width, height) {
  const camera = new PerspectiveCamera(40, width / height, .1, 120);
  camera.position.set(0, 2.4, 8.55);
  camera.updateMatrixWorld();
  const scene = new Scene();
  const sounds = [], flashes = [];
  const fireworks = new Fireworks(scene, camera, { width, height },
    (phase, pan) => sounds.push({ phase, pan }), position => flashes.push(position));
  return { fireworks, scene, sounds, flashes };
}

test('Каждая ракета залпа звучит на старте и при раскрытии, после затухания сцена пуста', () => {
  for (const [width, height] of [[1440, 900], [375, 812]]) {
    const { fireworks, scene, sounds, flashes } = setup(width, height);
    fireworks.salvo(false);
    assert.equal(sounds[0].phase, 'launch');
    const start = fireworks.started;
    for (let ms = 0; ms <= 6500; ms += 50) fireworks.update(start + ms);
    const pans = phase => sounds.filter(s => s.phase === phase).map(s => s.pan).sort();
    assert.equal(pans('launch').length, 5);
    assert.deepEqual(pans('burst'), pans('launch'));
    assert.equal(flashes.length, 5);
    assert.equal(scene.children.length, 0);
  }
});

test('При сокращённом движении запускается одна ракета без вспышки', () => {
  const { fireworks, sounds, flashes } = setup(375, 812);
  fireworks.salvo(true);
  fireworks.update(fireworks.started + 1100);
  fireworks.update(fireworks.started + 5000);
  assert.deepEqual(sounds.map(s => s.phase), ['launch', 'burst']);
  assert.equal(flashes.length, 0);
});

test('В полночь три волны салюта, при сокращении движения одна ракета', () => {
  for (const reduced of [true, false]) {
    const { fireworks, scene, sounds } = setup(1280, 720);
    fireworks.salvo(reduced, true);
    for (let ms = 0; ms <= 17000; ms += 50) fireworks.update(fireworks.started + ms);
    for (const phase of ['launch','burst']) {
      assert.equal(sounds.filter(s => s.phase === phase).length, reduced ? 1 : 15);
    }
    assert.equal(scene.children.length, 0);
  }
});

test('Частые нажатия ограничены, при уходе со страницы серия отменяется', () => {
  const { fireworks, scene, sounds } = setup(1280, 720);
  for (let i = 0; i < 16; i++) fireworks.salvo(false);
  assert.equal(scene.children.length, 1);
  for (let i = 0; i < 16; i++) fireworks.launch(.45, .2, false);
  assert.equal(scene.children.length, 8);
  fireworks.clear();
  fireworks.update(fireworks.started + 2000);
  assert.equal(scene.children.length, 0);
  assert.equal(sounds.length, 8);
});
