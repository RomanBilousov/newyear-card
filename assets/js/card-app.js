import {
  getHoliday,
  PRESET_OPTIONS,
  SITE_HOST,
  SITE_URL,
  SOUND_OPTIONS,
  TRACK_OPTIONS,
} from './holidays.js?v=14';
import { readConfigFromLocation, resolveCardText } from './codec.js?v=14';
import { BellsAudioEngine } from './bells-audio.js?v=13';
import { WinterScene } from './tree-scene.js?v=12';
import { setupMagic, countdown } from './celebration.js?v=12';
import { revealGreeting } from './greeting-reveal.js?v=11';

const params = new URLSearchParams(window.location.search);
const isPreviewLit = params.get('preview') === 'lit';
const isPreviewIntro = params.get('preview') === 'intro';
const isPreview = isPreviewLit || isPreviewIntro;

const cfg = readConfigFromLocation(window.location);
const hol = getHoliday(cfg.holiday);
const labels = hol.ui[cfg.lang] || hol.ui.ru;
const ui = cfg.formal ? labels : { ...labels, ...labels.informal };
const fortunes = (hol.fortunes && (hol.fortunes[cfg.lang] || hol.fortunes.ru)) || [];

document.documentElement.lang = cfg.lang === 'ua' ? 'uk' : cfg.lang;
document.title = cfg.name ? ui.headingNamed(cfg.name) : ui.pageTitle;

// Безопасное заполнение текстов строго через textContent
const introOverlay = document.getElementById('intro-overlay');
const canvas = document.getElementById('tree-canvas');
document.body.dataset.scene = cfg.setting;
const greetingSheet = document.getElementById('greeting-sheet');
const restoreBtn = document.getElementById('btn-restore-note');
const fxToast = document.getElementById('fx-toast');
const wishPopover = document.getElementById('wish-popover');
const wishInput = document.getElementById('wish-input');
const fortunePopover = document.getElementById('fortune-popover');
const fortuneText = document.getElementById('fortune-text');

document.getElementById('intro-badge-text').textContent = ui.badge;
document.getElementById('intro-title').textContent = ui.introTitle[0];
document.getElementById('intro-accent').textContent = ui.introTitle[1];
document.getElementById('intro-sub').textContent = cfg.name;
canvas.setAttribute('aria-label', ui.treeControls);
document.getElementById('btn-ignite').title = ui.introHint;
document.getElementById('btn-ignite-label').textContent = ui.introCta;
document.getElementById('intro-hint').textContent = ui.spinHint;

document.getElementById('greeting-title').textContent = cfg.name
  ? ui.headingNamed(cfg.name)
  : ui.headingGeneric;
document.getElementById('greeting-body').textContent = resolveCardText(cfg);
document.getElementById('greeting-signature').textContent = cfg.signature;

const siteLink = document.getElementById('greeting-site');
siteLink.href = SITE_URL;
siteLink.textContent = SITE_HOST;
siteLink.classList.toggle('is-hidden', !cfg.showSite);

document.getElementById('star-hint').textContent = ui.starHint;
document.getElementById('restore-label').textContent = ui.showCard;
for (const [id, label] of [
  ['btn-firework', ui.fireworkBtn], ['btn-snowglobe', ui.snowGlobeBtn],
  ['btn-wish', ui.wishBtn], ['btn-fortune', ui.fortuneBtn], ['btn-preset', ui.styleBtn],
]) {
  const button = document.getElementById(id);
  button.title = label;
  button.querySelector('span').textContent = label;
}
document.getElementById('wish-title').textContent = ui.wishTitle;
for (const id of ['btn-wish-close', 'btn-fortune-close']) {
  document.getElementById(id).setAttribute('aria-label', ui.close);
}
wishInput.placeholder = ui.wishPlaceholder;
document.getElementById('btn-wish-send').textContent = ui.wishSend;
document.getElementById('fortune-title').textContent = ui.fortuneBtn;
document.getElementById('btn-fortune-next').textContent = ui.fortuneNext;

const selectTrack = document.getElementById('select-track');
for (const tr of TRACK_OPTIONS) {
  const opt = document.createElement('option');
  opt.value = tr.id;
  opt.textContent = tr.labels[cfg.lang] || tr.labels.ru;
  selectTrack.appendChild(opt);
}
selectTrack.value = cfg.track;

let noteVisible = true;
let noteReady = isPreviewLit;
let finishGreeting;
let ignited = isPreviewLit;
let fortuneIdx = Math.floor(Math.random() * Math.max(1, fortunes.length));
let toastTimer = null;
let wishTimer = null;

function showFxToast(msg) {
  fxToast.textContent = msg;
  fxToast.classList.toggle('wish-toast', msg === ui.wishSent);
  fxToast.classList.remove('is-hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => fxToast.classList.add('is-hidden'), 2400);
}

function closePopovers() {
  wishPopover.classList.add('is-hidden');
  if (document.body.classList.contains('gift-open')) {
    scene.reveal.close();
    audio.stopGiftSound();
    document.body.classList.remove('gift-open');
    if (fortunePopover.contains(document.activeElement)) canvas.focus({ preventScroll: true });
  }
  fortunePopover.classList.add('is-hidden');
}

const audio = new BellsAudioEngine({
  onBeat: (amt) => { if (audio.playing && !document.hidden) scene.pulseBeat(amt); },
  onFallback() {
    selectTrack.value = audio.trackId;
    syncUI();
    showFxToast(ui.musicFallback);
  },
});
audio.setTrack(cfg.track, false);
audio.setSoundMode(cfg.sound);

function effectsAudible() {
  return !isPreview && !document.hidden && (!ignited || audio.playing);
}

function ring(id, height) {
  if (effectsAudible()) audio.glass(id, height);
}
const openBall = setupMagic(ui, cfg, ring, closePopovers);
let yearTimer;
function celebrate(midnight) {
  const year = document.getElementById('year-flare');
  clearTimeout(yearTimer);
  year.hidden = false;
  document.body.classList.add('celebrating');
  if (midnight) {
    for (const dlg of document.querySelectorAll('dialog[open]')) dlg.close();
    closePopovers();
    scene.launchFireworkSalvo(true);
    if (effectsAudible() && audio.ctx?.state === 'running') audio.midnight();
  } else if (effectsAudible()) audio.playIgnitionSound(3.1);
  yearTimer = setTimeout(() => {
    year.hidden = true;
    document.body.classList.remove('celebrating');
  }, scene.motion.matches ? 3000 : 7800);
}

const scene = new WinterScene(canvas, {
  ignited: isPreviewLit,
  setting: cfg.setting,
  preset: cfg.preset,
  onChime: (id, height, personal) => {
    ring(id, height);
    if (personal) openBall();
  },
  onFinale: () => celebrate(false),
  onStarTap: (flight) => {
    if (effectsAudible()) audio.playWishLaunchSound(flight);
  },
  onOrnamentPlaced: (count, normHeight) => {
    if (ignited && effectsAudible()) audio.ringOrnamentBell(normHeight);
    if (count === 1 || count % 5 === 0) {
      showFxToast(ui.ornamentToast(count));
    }
  },
  onFireworkSound: (phase, pan, duration) => {
    if (effectsAudible()) {
      audio.playFireworkSound(phase, pan, duration);
    }
  },
  onGiftTap: (delay) => {
    finishGreeting?.();
    wishPopover.classList.add('is-hidden');
    document.body.classList.add('gift-open');
    if (effectsAudible()) audio.playGiftSound(delay);
  },
  onGiftDismiss: closePopovers,
  onFortune: openFortune,
});
countdown(ui, () => celebrate(true));


const btnMusic = document.getElementById('btn-music');
const iconPlay = document.getElementById('icon-play');
const iconEq = document.getElementById('icon-eq');
const btnSoundMode = document.getElementById('btn-sound-mode');
if (isPreview) btnMusic.closest('.music-pill').classList.add('is-hidden');
selectTrack.setAttribute('aria-label', ui.trackLabel);
btnMusic.setAttribute('aria-label', ui.soundOn);
const btnToggleNote = document.getElementById('btn-toggle-note');
const btnMinimizeNote = document.getElementById('btn-minimize-note');
btnMinimizeNote.setAttribute('aria-label', ui.hideCard);
btnSoundMode.title = ui.changeSound;

function getSoundLabel(id) {
  const found = SOUND_OPTIONS.find((s) => s.id === id) || SOUND_OPTIONS[0];
  return found.labels[cfg.lang] || found.labels.ru;
}

function syncUI() {
  audio.fireplace(cfg.setting === 'salon' && audio.playing && effectsAudible());
  btnMusic.classList.toggle('is-playing', audio.playing);
  btnMusic.setAttribute('aria-pressed', String(audio.playing));
  iconPlay.classList.toggle('is-hidden', audio.playing);
  iconEq.classList.toggle('is-hidden', !audio.playing);
  btnSoundMode.textContent = getSoundLabel(audio.soundMode);
  btnSoundMode.hidden = audio.trackId === 'magic';
  document.querySelector('.music-pill .pill-divider').hidden = btnSoundMode.hidden;

  document.body.classList.toggle('lit', ignited);
  document.body.classList.toggle('reading', noteReady && noteVisible);
  introOverlay.classList.toggle('is-hidden', ignited);
  greetingSheet.classList.toggle('is-hidden', !noteReady || !noteVisible);
  restoreBtn.classList.toggle('is-hidden', !noteReady || noteVisible);
  btnToggleNote.hidden = !noteReady;
  btnToggleNote.textContent = noteVisible ? ui.hideCard : ui.showCard;
}

function showGreeting(star) {
  const show = () => {
    noteReady = true;
    syncUI();
  };
  if (scene.motion.matches || scene.reveal.gift || document.hidden) return show();
  finishGreeting = revealGreeting(greetingSheet, star, show, () => { finishGreeting = null; });
}

function igniteCard() {
  if (ignited) return;
  closePopovers();
  ignited = true;
  noteVisible = true;
  const arrival = scene.ignite(showGreeting);
  if (!isPreview) {
    audio.playIgnitionSound(arrival);
    audio.start({ delaySec: arrival + .24 });
  }
  syncUI();
}

function triggerSnowGlobeAction() {
  closePopovers();
  const duration = scene.triggerSnowGlobe();
  if (duration && effectsAudible()) audio.playSnowGlobeSound(duration);
}

function openFortune() {
  scene.collectGift();
  document.getElementById('gift-progress').textContent =
    ui.gifts + ' · ' + scene.opened.size + ' / ' + scene.giftBoxes.length;
  wishPopover.classList.add('is-hidden');
  if (fortunes.length > 0) {
    fortuneText.textContent = fortunes[fortuneIdx % fortunes.length];
    fortuneIdx = (fortuneIdx + 1) % fortunes.length;
  }
  fortunePopover.classList.remove('is-hidden');
  document.getElementById('btn-fortune-next').focus({ preventScroll: true });
}

document.addEventListener('visibilitychange', () => {
  audio.fireplace(cfg.setting === 'salon' && audio.playing && effectsAudible());
  if (document.hidden) {
    finishGreeting?.();
    if (scene.reveal.gift) {
      closePopovers();
      scene.reveal.finish();
    }
    audio.stopEffects();
    clearTimeout(wishTimer);
  }
});

// Основные действия
document.getElementById('btn-ignite').addEventListener('click', igniteCard);

btnMusic.addEventListener('click', () => {
  if (audio.playing) audio.stop();
  else audio.start();
  syncUI();
});

selectTrack.addEventListener('change', (e) => {
  audio.setTrack(e.target.value, true);
  if (!audio.playing) audio.start();
  syncUI();
});

btnSoundMode.addEventListener('click', () => {
  const idx = SOUND_OPTIONS.findIndex((s) => s.id === audio.soundMode);
  const next = SOUND_OPTIONS[(idx + 1) % SOUND_OPTIONS.length];
  audio.setSoundMode(next.id);
  if (!audio.playing) audio.start();
  syncUI();
});

// Интерактивные кнопки: салют, снежный шар, желание, сюрприз, стиль
document.getElementById('btn-firework').addEventListener('click', () => {
  closePopovers();
  scene.launchFireworkSalvo();
});

document.getElementById('btn-snowglobe').addEventListener('click', triggerSnowGlobeAction);

document.getElementById('btn-wish').addEventListener('click', () => {
  const wasOpen = !wishPopover.classList.contains('is-hidden');
  closePopovers();
  if (!wasOpen) {
    wishPopover.classList.remove('is-hidden');
    setTimeout(() => wishInput.focus(), 60);
  }
});

document.getElementById('btn-wish-close').addEventListener('click', closePopovers);

document.getElementById('wish-form').addEventListener('submit', (e) => {
  e.preventDefault();
  wishInput.blur();
  wishInput.value = '';
  closePopovers();
  const flight = scene.launchShootingStar();
  clearTimeout(wishTimer);
  wishTimer = setTimeout(() => showFxToast(ui.wishSent), flight * 1000);
});

document.getElementById('btn-fortune').addEventListener('click', () => {
  if (document.body.classList.contains('gift-open')) closePopovers();
  else scene.openGift();
});

document.getElementById('btn-fortune-next').addEventListener('click', () => {
  scene.reveal.repeat();
  if (effectsAudible()) audio.playGiftSound(0);
});
document.getElementById('btn-fortune-close').addEventListener('click', closePopovers);

document.getElementById('btn-preset').addEventListener('click', () => {
  const idx = PRESET_OPTIONS.findIndex((p) => p.id === scene.state.preset);
  const next = PRESET_OPTIONS[(idx + 1) % PRESET_OPTIONS.length];
  closePopovers();
  const climb = scene.applyPreset(next.id);
  if (effectsAudible()) audio.playStyleSound(climb);
  if (isPreview && window.parent !== window) {
    window.parent.postMessage({ type: 'preset-selected', preset: next.id }, location.origin);
  }
});

function toggleNote() {
  if (!noteReady) return;
  finishGreeting?.();
  noteVisible = !noteVisible;
  syncUI();
}
btnToggleNote.addEventListener('click', toggleNote);
btnMinimizeNote.addEventListener('click', toggleNote);
restoreBtn.addEventListener('click', toggleNote);

// Поддержка встряхивания телефона (эффект «снежного шара»)
let lastShakeTime = 0;
if (typeof window.DeviceMotionEvent !== 'undefined') {
  window.addEventListener('devicemotion', (e) => {
    if (!ignited) return;
    const acc = e.accelerationIncludingGravity;
    if (!acc) return;
    const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
    const now = Date.now();
    if (mag > 26 && now - lastShakeTime > 2800) {
      lastShakeTime = now;
      triggerSnowGlobeAction();
    }
  });
}

// Горячие клавиши на десктопе
window.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT')) {
    if (e.key === 'Escape') closePopovers();
    return;
  }
  if (e.target === canvas) {
    if (e.key === 'ArrowLeft') scene.state.rotY -= 0.16;
    else if (e.key === 'ArrowRight') scene.state.rotY += 0.16;
    else if (e.key === 'Enter' && !e.repeat) scene.openGift();
    else if (e.key === ' ') scene.addOrnament();
    if (['ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      return;
    }
  }
  if (e.key === 'Escape') closePopovers();
  if (e.target.closest('button, a') && ['Enter', ' '].includes(e.key)) return;
  if (!ignited && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    igniteCard();
    return;
  }
  if (!ignited) return;
  const k = e.key.toLowerCase();
  if (k === 'm' && !isPreview) { if (audio.playing) audio.stop(); else audio.start(); syncUI(); }
  else if (k === 'f') { scene.launchFireworkSalvo(); }
  else if (k === 's') { triggerSnowGlobeAction(); }
  else if (k === 'b') { if (effectsAudible()) audio.ringWelcomeChime(); scene.spawnSparkBurst(); }
  else if (k === 'h') toggleNote();
});

window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== window.parent) return;
  if (e.data?.type === 'preview-preset' && isPreview) {
    if (PRESET_OPTIONS.some(p => p.id === e.data.preset) && e.data.preset !== scene.state.preset) {
      closePopovers();
      scene.applyPreset(e.data.preset);
    }
    return;
  }
  if (!e.data || e.data.type !== 'preview-mode') return;
  finishGreeting?.();
  closePopovers();
  if (e.data.mode === 'intro') {
    noteReady = false;
    ignited = false;
    scene.setIgnitedImmediate(false);
    syncUI();
  } else if (e.data.mode === 'lit') {
    noteReady = true;
    ignited = true;
    noteVisible = true;
    scene.setIgnitedImmediate(true);
    syncUI();
  }
});

syncUI();
