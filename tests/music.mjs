import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BellsAudioEngine } from '../assets/js/bells-audio.js';

test('Отключение сразу после смены мелодии отменяет все запуски', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const audio = new BellsAudioEngine();
  // На странице плеер включён, смена трека и отключение происходят за один кадр.
  t.mock.method(audio, 'start', () => { audio.playing = true; });
  audio.start();
  audio.setTrack('chimes');
  audio.stop();
  t.mock.timers.tick(500);
  assert.equal(audio.playing, false);
});

test('Выбор записи до зажигания сохраняется без автозапуска', () => {
  const audio = new BellsAudioEngine();
  audio.setTrack('magic');
  assert.equal(audio.trackId, 'magic');
  assert.equal(audio.playing, false);
  assert.equal(audio.ctx, null);
  audio.setTrack('unknown');
  assert.equal(audio.trackId, 'magic');
  audio.setTrack('shchedryk');
  assert.equal(audio.trackId, 'shchedryk');
});
