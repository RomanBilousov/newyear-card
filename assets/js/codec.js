/**
 * Компактное URL-кодирование параметров открытки (?c=...) без бэкенда.
 * Дефолтные поля не пишутся в payload, чтобы ссылки оставались короткими.
 */

import {
  DEFAULT_HOLIDAY_ID,
  DEFAULT_PUBLIC_ORIGIN,
  getDefaultSignature,
  getHoliday,
  getRoleMeta,
  getTemplateList,
  LANGS,
  PRESET_OPTIONS,
  SETTINGS,
  SOUND_OPTIONS,
  TRACK_OPTIONS,
} from './holidays.js?v=14';

const VALID_LANGS = new Set(LANGS.map((l) => l.id));
const VALID_SETTINGS = new Set(SETTINGS.map((s) => s.id));
const VALID_PRESETS = new Set(PRESET_OPTIONS.map((p) => p.id));
const VALID_TRACKS = new Set(TRACK_OPTIONS.map((t) => t.id));
const VALID_SOUNDS = new Set(SOUND_OPTIONS.map((s) => s.id));

function readLanguage(value, fallback) {
  const code = typeof value === 'string' ? value.toLowerCase() : '';
  if (code === 'uk' || code === 'uk-ua') return 'ua';
  return VALID_LANGS.has(code) ? code : fallback;
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str) {
  let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function getDefaultCardConfig(holidayId = DEFAULT_HOLIDAY_ID) {
  const hol = getHoliday(holidayId);
  const d = hol.defaults;
  const roleMeta = getRoleMeta(d.role);
  return {
    holiday: hol.id,
    role: roleMeta.id,
    lang: d.lang,
    formal: roleMeta.defaultFormal,
    name: '',
    variant: d.variant,
    customText: '',
    signature: getDefaultSignature(hol.id, roleMeta.id, d.lang),
    showSite: roleMeta.defaultShowSite,
    setting: d.setting,
    preset: d.preset,
    track: d.track,
    sound: d.sound,
  };
}

export function encodeCardConfig(cfg) {
  const hol = getHoliday(cfg.holiday);
  const d = hol.defaults;
  const roleMeta = getRoleMeta(cfg.role);
  const payload = {};

  if (hol.id !== DEFAULT_HOLIDAY_ID) payload.h = hol.id;
  if (roleMeta.id !== d.role) payload.r = roleMeta.short;
  if (cfg.lang && cfg.lang !== d.lang) payload.l = cfg.lang;

  const formal = Boolean(cfg.formal);
  if (formal !== roleMeta.defaultFormal) payload.fm = formal ? 1 : 0;

  const cleanName = String(cfg.name || '').trim().slice(0, 64);
  if (cleanName) payload.n = cleanName;

  const cleanCustom = String(cfg.customText || '').trim().slice(0, 480);
  if (cleanCustom) {
    payload.t = cleanCustom;
  } else if (Number.isInteger(cfg.variant) && cfg.variant > 0) {
    payload.v = cfg.variant;
  }

  const defSig = getDefaultSignature(hol.id, roleMeta.id, cfg.lang || d.lang);
  const cleanSig = String(cfg.signature || '').trim().slice(0, 48);
  if (cleanSig && cleanSig !== defSig) payload.s = cleanSig;

  const showSite = Boolean(cfg.showSite);
  if (showSite !== roleMeta.defaultShowSite) payload.w = showSite ? 1 : 0;

  if (VALID_SETTINGS.has(cfg.setting) && cfg.setting !== d.setting) payload.bg = cfg.setting;
  if (cfg.preset && cfg.preset !== d.preset) payload.p = cfg.preset;
  if (cfg.track && cfg.track !== d.track) payload.tr = cfg.track;
  if (cfg.sound && cfg.sound !== d.sound) payload.snd = cfg.sound;

  if (Object.keys(payload).length === 0) return '';
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  return bytesToBase64Url(bytes);
}

export function decodeCardConfig(encoded) {
  const base = getDefaultCardConfig();
  if (!encoded || typeof encoded !== 'string') return base;

  try {
    const json = new TextDecoder().decode(base64UrlToBytes(encoded.trim()));
    const p = JSON.parse(json);
    if (!p || typeof p !== 'object') return base;

    const hol = getHoliday(typeof p.h === 'string' ? p.h : DEFAULT_HOLIDAY_ID);
    const d = hol.defaults;
    const roleMeta = getRoleMeta(typeof p.r === 'string' ? p.r : d.role);
    const lang = readLanguage(p.l, d.lang);
    const formal = typeof p.fm === 'number' ? p.fm === 1 : roleMeta.defaultFormal;
    const showSite = typeof p.w === 'number' ? p.w === 1 : roleMeta.defaultShowSite;
    const defSig = getDefaultSignature(hol.id, roleMeta.id, lang);

    const templates = getTemplateList(hol.id, roleMeta.id, lang, formal);
    const variant = Number.isInteger(p.v) && p.v >= 0 && p.v < templates.length ? p.v : 0;

    return {
      holiday: hol.id,
      role: roleMeta.id,
      lang,
      formal,
      name: typeof p.n === 'string' ? p.n.trim().slice(0, 64) : '',
      variant,
      customText: typeof p.t === 'string' ? p.t.trim().slice(0, 480) : '',
      signature: typeof p.s === 'string' && p.s.trim() ? p.s.trim().slice(0, 48) : defSig,
      showSite,
      setting: VALID_SETTINGS.has(p.bg) ? p.bg : d.setting,
      preset: VALID_PRESETS.has(p.p) ? p.p : d.preset,
      track: VALID_TRACKS.has(p.tr) ? p.tr : d.track,
      sound: VALID_SOUNDS.has(p.snd) ? p.snd : d.sound,
    };
  } catch {
    return base;
  }
}

export function resolveCardText(cfg) {
  if (cfg.customText && cfg.customText.trim()) return cfg.customText.trim();
  const list = getTemplateList(cfg.holiday, cfg.role, cfg.lang, cfg.formal);
  return list[cfg.variant % Math.max(1, list.length)] || '';
}

export function buildCardUrl(cfg, baseOrigin = DEFAULT_PUBLIC_ORIGIN) {
  const code = encodeCardConfig(cfg);
  const cleanOrigin = baseOrigin.replace(/\/+$/, '');
  return code ? `${cleanOrigin}/?c=${code}` : `${cleanOrigin}/`;
}

export function readConfigFromLocation(loc = window.location) {
  const params = new URLSearchParams(loc.search);
  const code = params.get('c');
  if (code) return decodeCardConfig(code);

  // Также поддерживаем простые читаемые параметры на случай ручной ссылки (?to=...&role=...&lang=...)
  const base = getDefaultCardConfig();
  const setting = params.get('scene');
  if (VALID_SETTINGS.has(setting)) base.setting = setting;
  const hasSimple = params.has('to') || params.has('role') || params.has('lang');
  if (!hasSimple) return base;

  const roleMeta = getRoleMeta(params.get('role') || base.role);
  const lang = readLanguage(params.get('lang'), base.lang);
  const formal = params.has('formal') ? params.get('formal') === '1' : roleMeta.defaultFormal;
  return {
    ...base,
    role: roleMeta.id,
    lang,
    formal,
    name: (params.get('to') || '').trim().slice(0, 64),
    signature: getDefaultSignature(base.holiday, roleMeta.id, lang),
    showSite: roleMeta.defaultShowSite,
  };
}
