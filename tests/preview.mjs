import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { buildCardUrl, getDefaultCardConfig } from '../assets/js/codec.js';
import { createCardServer } from '../server.mjs';

let origin;
const server = createCardServer();
before(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
});
after(() => server.close());

const get = (path, method = 'GET') => fetch(origin + path, {
  method, headers: { 'User-Agent': 'TelegramBot (like TwitterBot)' },
});

function tags(html) {
  const entries = [...html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]+)"/g)];
  const result = Object.fromEntries(entries.map(([, key, value]) => [key, value]));
  assert.equal(Object.keys(result).length, entries.length);
  return result;
}

test('Шесть обложек и локализованные метатеги видны без JavaScript', async () => {
  const covers = new Set();
  for (const [lang, locale, title, action] of [
    ['ru', 'ru_RU', 'поздравление', 'Нажмите'],
    ['ua', 'uk_UA', 'привітання', 'Натисніть'],
    ['en', 'en_US', 'greeting', 'Tap'],
  ]) {
    for (const setting of ['lake', 'salon']) {
      const url = new URL(buildCardUrl({ ...getDefaultCardConfig(), lang, setting,
        name: 'ИМЯ ПОЛУЧАТЕЛЯ', customText: 'Личный текст <b>пожелания</b>' }));
      const response = await get('/' + url.search);
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.doesNotMatch(html, /ИМЯ ПОЛУЧАТЕЛЯ|Личный текст/);
      assert.ok(html.includes('<html lang="' + locale.slice(0, 2) + '">'));
      const meta = tags(html);
      assert.equal(meta['og:locale'], locale);
      assert.equal(meta['og:url'], url.href);
      assert.ok(meta['og:title'].toLowerCase().includes(title));
      assert.ok(meta['og:description'].includes(action));
      assert.equal(meta.description, meta['og:description']);
      assert.equal(meta['twitter:card'], 'summary_large_image');
      for (const key of ['title', 'description', 'image', 'image:alt']) {
        assert.ok(meta['og:' + key]);
        assert.equal(meta['twitter:' + key], meta['og:' + key]);
      }
      const image = new URL(meta['og:image']);
      assert.equal(image.origin, url.origin);
      assert.ok(image.pathname.endsWith('/open-' + setting + '-' + lang + '.jpg'));
      covers.add(image.href);
      const head = await get(image.pathname, 'HEAD');
      assert.equal(head.status, 200);
      assert.equal(head.headers.get('content-type'), 'image/jpeg');
      const jpg = Buffer.from(await (await get(image.pathname)).arrayBuffer());
      assert.equal(jpg.length, Number(head.headers.get('content-length')));
      const frame = jpg.indexOf(Buffer.from([0xff, 0xc0]));
      assert.ok(frame > 0);
      assert.equal(jpg.readUInt16BE(frame + 5), 630);
      assert.equal(jpg.readUInt16BE(frame + 7), 1200);
    }
  }
  assert.equal(covers.size, 6);
});

test('Короткая ссылка, приоритет кода и неверные параметры', async () => {
  for (const lang of ['ua', 'uk', 'uk-UA']) {
    const meta = tags(await (await get('/?lang=' + lang + '&scene=salon')).text());
    assert.equal(meta['og:locale'], 'uk_UA');
    assert.match(meta['og:image'], /open-salon-ua.jpg$/);
  }
  const html = await (await get('/?c=eyJsIjoiZW4ifQ&lang=ua&scene=salon')).text();
  assert.equal(tags(html)['og:locale'], 'en_US');
  assert.match(tags(html)['og:image'], /open-lake-en.jpg$/);
  const fallback = await (await get('/?c=%%%&to=%22%3E%3Ctest-tag%3E')).text();
  assert.equal(tags(fallback)['og:locale'], 'ru_RU');
  assert.ok(!fallback.includes('<test-tag>'));
});

test('Конструктор, ресурсы и границы публичных файлов', async () => {
  assert.equal((await get('/create')).url, origin + '/create/');
  assert.equal((await get('/assets/js/card-app.js?v=14')).status, 200);
  for (const path of ['/server.mjs', '/.git/config', '/assets/../package.json', '/tests/preview.mjs']) {
    assert.equal((await get(path)).status, 404);
  }
  assert.equal((await get('/', 'POST')).status, 405);
});
