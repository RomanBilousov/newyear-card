import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeCardConfig, encodeCardConfig, readConfigFromLocation, resolveCardText } from '../assets/js/codec.js';
import { getTemplateList } from '../assets/js/holidays.js';

test('Украинский язык по короткой и персональной ссылкам', () => {
  for (const lang of ['ua', 'uk', 'uk-UA', 'uk-ua', 'UA']) {
    const card = readConfigFromLocation({ search: '?lang=' + lang + '&role=clients' });
    assert.equal(card.lang, 'ua', lang);
    assert.equal(card.signature, 'Роман Білоусов');
    assert.equal(card.formal, true);
    const code = Buffer.from(JSON.stringify({ l: lang, r: 'c' })).toString('base64url');
    assert.deepEqual(decodeCardConfig(code), card);
  }
});

test('У каждой роли по три украинских поздравления на «ти» и на «ви»', () => {
  const seen = new Set();
  for (const role of ['family', 'friends', 'clients']) {
    for (const formal of [false, true]) {
      const texts = getTemplateList('ny27', role, 'ua', formal);
      assert.equal(texts.length, 3, role + ' / ' + formal);
      const card = readConfigFromLocation({ search: '?lang=ua&role=' + role + '&formal=' + Number(formal) });
      assert.equal(card.signature, role === 'clients' ? 'Роман Білоусов' : 'Рома');
      for (const [variant, text] of texts.entries()) {
        assert.match(text, /[іїєґ]/iu);
        assert.doesNotMatch(text, /[ыэёъ]/iu);
        assert.ok(text.length <= 480);
        seen.add(text);
        const link = encodeCardConfig({ ...card, variant });
        const opened = decodeCardConfig(link);
        assert.equal(opened.lang, 'ua');
        assert.equal(opened.role, role);
        assert.equal(opened.formal, formal);
        assert.equal(opened.variant, variant);
        assert.equal(resolveCardText(opened), text);
      }
    }
  }
  assert.equal(seen.size, 18);
});
