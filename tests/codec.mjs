import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeCardConfig, encodeCardConfig, getDefaultCardConfig, readConfigFromLocation } from '../assets/js/codec.js';
import { LANGS, PRESET_OPTIONS, ROLES, SETTINGS, getDefaultSignature } from '../assets/js/holidays.js';

test('Обе сцены сохраняют получателя, текст, язык и стиль ёлки', () => {
  for (const { id: setting } of SETTINGS) {
    for (const { id: role } of ROLES) {
      for (const { id: lang } of LANGS) {
        for (const { id: preset } of PRESET_OPTIONS) {
          for (const customText of ['', 'Вітаю, Alex! 🎄 <b>З Новим роком!</b>']) {
            const card = {
              ...getDefaultCardConfig(), setting, role, lang, preset, customText,
              name: 'Марія', signature: getDefaultSignature('ny27', role, lang),
            };
            assert.deepEqual(decodeCardConfig(encodeCardConfig(card)), card);
          }
        }
      }
    }
  }
});

test('Старые ссылки и пустые параметры открывают северное сияние', () => {
  const base = getDefaultCardConfig();
  assert.equal(base.setting, 'lake');
  assert.equal(encodeCardConfig(base), '');
  for (const code of ['', undefined, '%%%']) assert.deepEqual(decodeCardConfig(code), base);
  const legacy = Buffer.from('{"l":"en","n":"Alex","p":"cozy"}').toString('base64url');
  const card = decodeCardConfig(legacy);
  assert.equal(card.setting, 'lake');
  assert.equal(encodeCardConfig(card), legacy);
  assert.equal(readConfigFromLocation({ search: '?c=&scene=unknown' }).setting, 'lake');
  assert.equal(readConfigFromLocation({ search: '?scene=salon&lang=ua' }).setting, 'salon');
  const unknown = Buffer.from('{"bg":"unknown","n":"Alex"}').toString('base64url');
  assert.deepEqual(decodeCardConfig(unknown), { ...base, name: 'Alex' });
});

test('Оркестровая запись передаётся явно, прежний выбор по умолчанию сохранён', () => {
  for (const { id: lang } of LANGS) {
    for (const { id: setting } of SETTINGS) {
      const card = { ...getDefaultCardConfig(), lang, setting, track: 'magic',
        signature: getDefaultSignature('ny27', getDefaultCardConfig().role, lang) };
      assert.deepEqual(decodeCardConfig(encodeCardConfig(card)), card);
    }
  }
  assert.equal(decodeCardConfig('eyJuIjoiQW5uYSJ9').track, 'shchedryk');
  assert.equal(decodeCardConfig('').track, 'shchedryk');
});
