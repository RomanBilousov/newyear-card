import {
  DEFAULT_PUBLIC_ORIGIN,
  getDefaultSignature,
  getHoliday,
  getRoleMeta,
  getTemplateList,
  HOLIDAYS,
  LANGS,
  PRESET_OPTIONS,
  ROLES,
  SETTINGS,
  SOUND_OPTIONS,
  TRACK_OPTIONS,
} from './holidays.js?v=14';
import {
  buildCardUrl,
  decodeCardConfig,
  encodeCardConfig,
  getDefaultCardConfig,
  resolveCardText,
} from './codec.js?v=14';
import { BellsAudioEngine } from './bells-audio.js?v=13';

const HISTORY_KEY = 'rb_newyear_card_history_v1';

const state = getDefaultCardConfig();
// Старые ссылки без tr продолжают открываться со «Щедриком».
state.track = 'magic';
let previewMode = 'intro'; // 'intro' | 'lit'
let previewTimer = null;

// DOM refs
const inpHoliday = document.getElementById('inp-holiday');
const inpSetting = document.getElementById('inp-setting');
const inpName = document.getElementById('inp-name');
const nameHint = document.getElementById('name-hint');
const defaultNameHint = nameHint.textContent;
const defaultNamePlaceholder = inpName.placeholder;
const roleGroup = document.getElementById('role-group');
const langGroup = document.getElementById('lang-group');
const formalityWrap = document.getElementById('formality-wrap');
const formalityGroup = document.getElementById('formality-group');
const inpText = document.getElementById('inp-text');
const btnNextVariant = document.getElementById('btn-next-variant');
const btnResetText = document.getElementById('btn-reset-text');
const inpSignature = document.getElementById('inp-signature');
const inpShowSite = document.getElementById('inp-show-site');
const inpTrack = document.getElementById('inp-track');
const inpSound = document.getElementById('inp-sound');
const inpPreset = document.getElementById('inp-preset');
const outUrl = document.getElementById('out-url');
const urlLength = document.getElementById('url-length');
const btnCopyUrl = document.getElementById('btn-copy-url');
const btnCopyMsg = document.getElementById('btn-copy-msg');
const btnTgShare = document.getElementById('btn-tg-share');
const btnOpenPreview = document.getElementById('btn-open-preview');
const copyToast = document.getElementById('copy-toast');
const previewFrame = document.getElementById('preview-frame');
const prevModeIntro = document.getElementById('prev-mode-intro');
const prevModeLit = document.getElementById('prev-mode-lit');
const historyList = document.getElementById('history-list');
const btnListen = document.getElementById('btn-listen');
const player = new BellsAudioEngine({
  onFallback() {
    stopListening();
    showToast('Не удалось загрузить «Зимние чары». Проверьте подключение и попробуйте ещё раз.');
  },
});

function stopListening() {
  if (player.playing) player.stop();
  btnListen.textContent = 'Слушать';
}

btnListen.addEventListener('click', () => {
  if (player.playing) return stopListening();
  player.setSoundMode(state.sound);
  player.setTrack(state.track);
  player.start();
  if (player.playing) btnListen.textContent = 'Стоп';
  else showToast('Браузер не поддерживает воспроизведение музыки.');
});
btnOpenPreview.addEventListener('click', stopListening);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopListening();
});

// Build static controls from registries
function initControls() {
  for (const hol of Object.values(HOLIDAYS)) {
    const opt = document.createElement('option');
    opt.value = hol.id;
    opt.textContent = hol.labelRu;
    inpHoliday.appendChild(opt);
  }

  for (const setting of SETTINGS) {
    inpSetting.add(new Option(setting.labelRu, setting.id));
  }

  for (const role of ROLES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seg-btn';
    btn.dataset.role = role.id;
    btn.textContent = role.labelRu;
    btn.addEventListener('click', () => onRoleChange(role.id));
    roleGroup.appendChild(btn);
  }

  for (const lang of LANGS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seg-btn';
    btn.dataset.lang = lang.id;
    btn.textContent = lang.label;
    btn.title = lang.nameRu;
    btn.addEventListener('click', () => onLangChange(lang.id));
    langGroup.appendChild(btn);
  }

  for (const tr of TRACK_OPTIONS) {
    const opt = document.createElement('option');
    opt.value = tr.id;
    opt.textContent = tr.labelRu;
    inpTrack.appendChild(opt);
  }
  for (const s of SOUND_OPTIONS) {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.labelRu;
    inpSound.appendChild(opt);
  }
  for (const p of PRESET_OPTIONS) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.labelRu;
    inpPreset.appendChild(opt);
  }
}

function onRoleChange(newRole) {
  const prevDefaultSig = getDefaultSignature(state.holiday, state.role, state.lang);
  const meta = getRoleMeta(newRole);
  state.role = meta.id;
  state.formal = meta.defaultFormal;
  state.showSite = meta.defaultShowSite;
  state.variant = 0;
  if (!state.signature || state.signature === prevDefaultSig) {
    state.signature = getDefaultSignature(state.holiday, state.role, state.lang);
  }
  if (!state.customText) {
    inpText.value = resolveCardText(state);
  }
  syncAll();
}

function onLangChange(newLang) {
  const prevDefaultSig = getDefaultSignature(state.holiday, state.role, state.lang);
  state.lang = newLang;
  state.variant = 0;
  if (!state.signature || state.signature === prevDefaultSig) {
    state.signature = getDefaultSignature(state.holiday, state.role, state.lang);
  }
  if (!state.customText) {
    inpText.value = resolveCardText(state);
  }
  syncAll();
}

function getLocalPreviewUrl(mode = previewMode) {
  const code = encodeCardConfig(state);
  const base = new URL('../', window.location.href);
  if (code) base.searchParams.set('c', code);
  if (mode) base.searchParams.set('preview', mode);
  return base.toString();
}

function getPublicUrl() {
  return buildCardUrl(state, DEFAULT_PUBLIC_ORIGIN);
}

function getShareMessage() {
  const hol = getHoliday(state.holiday);
  const ui = hol.ui[state.lang] || hol.ui.ru;
  const prefix = state.formal ? ui.sharePrefixFormal : ui.sharePrefixInformal;
  const name = state.name.trim();
  const message = name && state.lang === 'ua' ? prefix.replace(/^З /, 'з ') : prefix;
  return (name ? name + ', ' : '') + message + '\n' + getPublicUrl();
}

function syncAll({ updateFrame = true } = {}) {
  inpHoliday.value = state.holiday;
  inpSetting.value = state.setting;
  inpName.value = state.name;
  const ukrainian = state.lang === 'ua';
  inpText.lang = ukrainian ? 'uk' : state.lang;
  inpName.lang = inpText.lang;
  nameHint.textContent = ukrainian ? 'Укажи имя в звательном падеже или оставь поле пустым' : defaultNameHint;
  inpName.placeholder = ukrainian ? 'Например, Олено, Андрію или Дорогі друзі' : defaultNamePlaceholder;
  inpSignature.value = state.signature;
  inpShowSite.checked = state.showSite;
  inpTrack.value = state.track;
  inpSound.disabled = state.track === 'magic';
  inpSound.value = inpSound.disabled ? 'orchestra' : state.sound;
  if (player.playing) {
    player.setSoundMode(state.sound);
    player.setTrack(state.track);
  }
  inpPreset.value = state.preset;

  // Segmented active states
  roleGroup.querySelectorAll('.seg-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.role === state.role);
  });
  langGroup.querySelectorAll('.seg-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.lang === state.lang);
  });
  formalityGroup.querySelectorAll('.seg-btn').forEach((b) => {
    const formal = b.dataset.formal === '1';
    b.textContent = ukrainian ? (formal ? 'На «ви»' : 'На «ти»') : (formal ? 'На «вы»' : 'На «ты»');
    b.classList.toggle('is-active', formal === state.formal);
  });
  formalityWrap.style.opacity = state.lang === 'en' ? '0.45' : '1';

  // Textarea sync
  const resolved = resolveCardText(state);
  if (document.activeElement !== inpText) {
    inpText.value = resolved;
  }
  btnResetText.classList.toggle('is-hidden', !state.customText);

  // Outputs
  const pubUrl = getPublicUrl();
  outUrl.value = pubUrl;
  urlLength.textContent = `${pubUrl.length} симв.`;

  const localOpen = new URL('../', window.location.href);
  const code = encodeCardConfig(state);
  if (code) localOpen.searchParams.set('c', code);
  btnOpenPreview.href = localOpen.toString();

  const tgText = getShareMessage().split('\n')[0];
  btnTgShare.href = `https://t.me/share/url?url=${encodeURIComponent(pubUrl)}&text=${encodeURIComponent(tgText)}`;

  prevModeIntro.classList.toggle('is-active', previewMode === 'intro');
  prevModeLit.classList.toggle('is-active', previewMode === 'lit');

  if (updateFrame) {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      previewFrame.src = getLocalPreviewUrl(previewMode);
    }, 220);
  }
}

function showToast(msg) {
  copyToast.textContent = msg;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { copyToast.textContent = ''; }, 2600);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    outUrl.focus();
    outUrl.select();
    document.execCommand('copy');
    showToast(successMsg);
  }
}

// Local history for Roman's convenience
function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveToHistory() {
  const pubUrl = getPublicUrl();
  const code = encodeCardConfig(state);
  const roleMeta = getRoleMeta(state.role);
  const entry = {
    name: state.name || 'Общее поздравление',
    tags: `${roleMeta.labelRu} · ${state.lang.toUpperCase()} · ${inpSetting.selectedOptions[0].textContent}`,
    url: pubUrl,
    code,
    ts: Date.now(),
  };
  const list = loadHistory().filter((item) => item.url !== pubUrl);
  list.unshift(entry);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 10)));
  } catch {
    // ignore quota errors
  }
  renderHistory();
}

function renderHistory() {
  const list = loadHistory();
  historyList.textContent = '';
  if (list.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'history-empty';
    empty.textContent = 'Пока пусто — скопируй первую ссылку, и она появится здесь.';
    historyList.appendChild(empty);
    return;
  }

  for (const item of list) {
    const row = document.createElement('div');
    row.className = 'history-item';

    const meta = document.createElement('div');
    meta.className = 'history-meta';
    const nameEl = document.createElement('span');
    nameEl.className = 'history-name';
    nameEl.textContent = item.name;
    const tagsEl = document.createElement('span');
    tagsEl.className = 'history-tags';
    tagsEl.textContent = item.tags;
    meta.append(nameEl, tagsEl);

    const btns = document.createElement('div');
    btns.className = 'history-btns';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'mini-btn';
    copyBtn.textContent = 'Копировать';
    copyBtn.addEventListener('click', () => copyText(item.url, `Ссылка для «${item.name}» скопирована`));

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'mini-btn';
    editBtn.textContent = 'Открыть';
    editBtn.addEventListener('click', () => {
      Object.assign(state, decodeCardConfig(item.code));
      inpText.value = resolveCardText(state);
      syncAll();
    });

    btns.append(copyBtn, editBtn);
    row.append(meta, btns);
    historyList.appendChild(row);
  }
}

// Event bindings
initControls();

inpHoliday.addEventListener('change', (e) => { state.holiday = e.target.value; syncAll(); });
inpSetting.addEventListener('change', () => { state.setting = inpSetting.value; syncAll(); });
inpName.addEventListener('input', (e) => { state.name = e.target.value; syncAll(); });

formalityGroup.querySelectorAll('.seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.formal = btn.dataset.formal === '1';
    state.variant = 0;
    if (!state.customText) inpText.value = resolveCardText(state);
    syncAll();
  });
});

inpText.addEventListener('input', (e) => {
  const list = getTemplateList(state.holiday, state.role, state.lang, state.formal);
  const currentTpl = list[state.variant % Math.max(1, list.length)] || '';
  state.customText = e.target.value.trim() === currentTpl.trim() ? '' : e.target.value;
  syncAll();
});

btnNextVariant.addEventListener('click', () => {
  const list = getTemplateList(state.holiday, state.role, state.lang, state.formal);
  state.customText = '';
  state.variant = (state.variant + 1) % Math.max(1, list.length);
  inpText.value = resolveCardText(state);
  syncAll();
});

btnResetText.addEventListener('click', () => {
  state.customText = '';
  inpText.value = resolveCardText(state);
  syncAll();
});

inpSignature.addEventListener('input', (e) => { state.signature = e.target.value; syncAll(); });
inpShowSite.addEventListener('change', (e) => { state.showSite = e.target.checked; syncAll(); });
inpTrack.addEventListener('change', (e) => { state.track = e.target.value; syncAll({ updateFrame: false }); });
inpSound.addEventListener('change', (e) => { state.sound = e.target.value; syncAll({ updateFrame: false }); });
function previewPreset() {
  previewFrame.contentWindow?.postMessage({ type: 'preview-preset', preset: state.preset }, location.origin);
}
// Если при выборе стиля ещё загружалась новая сцена, передаём выбор и после загрузки.
previewFrame.addEventListener('load', previewPreset);
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== previewFrame.contentWindow) return;
  if (e.data?.type !== 'preset-selected' || !PRESET_OPTIONS.some(p => p.id === e.data.preset)) return;
  state.preset = e.data.preset;
  syncAll({ updateFrame: false });
});
inpPreset.addEventListener('change', () => {
  state.preset = inpPreset.value;
  syncAll({ updateFrame: false });
  previewPreset();
});

btnCopyUrl.addEventListener('click', () => {
  saveToHistory();
  copyText(getPublicUrl(), 'Ссылка скопирована — можно отправлять!');
});

btnCopyMsg.addEventListener('click', () => {
  saveToHistory();
  copyText(getShareMessage(), 'Текст вместе со ссылкой скопирован!');
});

btnTgShare.addEventListener('click', () => saveToHistory());

prevModeIntro.addEventListener('click', () => {
  previewMode = 'intro';
  prevModeIntro.classList.add('is-active');
  prevModeLit.classList.remove('is-active');
  previewFrame.contentWindow?.postMessage({ type: 'preview-mode', mode: 'intro' }, location.origin);
});

prevModeLit.addEventListener('click', () => {
  previewMode = 'lit';
  prevModeLit.classList.add('is-active');
  prevModeIntro.classList.remove('is-active');
  previewFrame.contentWindow?.postMessage({ type: 'preview-mode', mode: 'lit' }, location.origin);
});

document.getElementById('btn-clear-history').addEventListener('click', () => {
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
});

syncAll();
renderHistory();
