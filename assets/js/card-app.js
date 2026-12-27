import {
  getHoliday,
  PRESET_OPTIONS,
  SITE_HOST,
  SITE_URL,
  SOUND_OPTIONS,
  TRACK_OPTIONS,
} from './holidays.js';
import { readConfigFromLocation, resolveCardText } from './codec.js';
import { BellsAudioEngine } from './bells-audio.js';
import { AsciiTreeScene } from './tree-scene.js';

const params = new URLSearchParams(window.location.search);
const isPreviewLit = params.get('preview') === 'lit';
const isPreviewIntro = params.get('preview') === 'intro';

const cfg = readConfigFromLocation(window.location);
const hol = getHoliday(cfg.holiday);
const ui = hol.ui[cfg.lang] || hol.ui.ru;

document.documentElement.lang = cfg.lang === 'ua' ? 'uk' : cfg.lang;
document.title = cfg.name ? ui.headingNamed(cfg.name) : ui.pageTitle;

// Populate text safely via textContent (zero innerHTML / XSS-proof)
const introOverlay = document.getElementById('intro-overlay');
const topBar = document.getElementById('top-bar');
const greetingSheet = document.getElementById('greeting-sheet');
const restoreBtn = document.getElementById('btn-restore-note');

document.getElementById('intro-badge-text').textContent = ui.badge;
document.getElementById('intro-title').textContent = cfg.name ? ui.introNamed(cfg.name) : ui.introGeneric;
document.getElementById('intro-sub').textContent = cfg.formal
  ? ui.introSubFormal(cfg.signature)
  : ui.introSubInformal(cfg.signature);
document.getElementById('btn-ignite-label').textContent = ui.introCta;
document.getElementById('intro-hint').textContent = ui.introHint;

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

// Track dropdown
const selectTrack = document.getElementById('select-track');
for (const tr of TRACK_OPTIONS) {
  const opt = document.createElement('option');
  opt.value = tr.id;
  opt.textContent = tr.labels[cfg.lang] || tr.labels.ru;
  selectTrack.appendChild(opt);
}
selectTrack.value = cfg.track;

// Audio & 3D ASCII Tree Scene
let noteVisible = true;
let ignited = isPreviewLit;

const audio = new BellsAudioEngine({
  onBeat: (amt) => scene.pulseBeat(amt),
});
audio.setTrack(cfg.track, false);
audio.setSoundMode(cfg.sound);

const scene = new AsciiTreeScene(document.getElementById('tree-canvas'), {
  ignited: isPreviewLit,
  verticalBias: isPreviewLit ? 0.37 : 0.48,
  onStarTap: () => {
    audio.ringWelcomeChime();
    scene.pulseBeat(0.75);
  },
});
scene.applyPreset(cfg.preset);

const btnMusic = document.getElementById('btn-music');
const iconPlay = document.getElementById('icon-play');
const iconEq = document.getElementById('icon-eq');
const btnSoundMode = document.getElementById('btn-sound-mode');
const btnToggleNote = document.getElementById('btn-toggle-note');
const btnMinimizeNote = document.getElementById('btn-minimize-note');

function getSoundLabel(id) {
  const found = SOUND_OPTIONS.find((s) => s.id === id) || SOUND_OPTIONS[0];
  return found.labels[cfg.lang] || found.labels.ru;
}

function syncUI() {
  btnMusic.classList.toggle('is-playing', audio.playing);
  iconPlay.classList.toggle('is-hidden', audio.playing);
  iconEq.classList.toggle('is-hidden', !audio.playing);
  btnSoundMode.textContent = getSoundLabel(audio.soundMode);

  if (!ignited) {
    introOverlay.classList.remove('is-hidden');
    topBar.classList.add('is-hidden');
    greetingSheet.classList.add('is-hidden');
    restoreBtn.classList.add('is-hidden');
    scene.setVerticalBias(0.48);
  } else {
    introOverlay.classList.add('is-hidden');
    topBar.classList.remove('is-hidden');
    greetingSheet.classList.toggle('is-hidden', !noteVisible);
    restoreBtn.classList.toggle('is-hidden', noteVisible);
    btnToggleNote.textContent = noteVisible ? ui.hideCard : ui.showCard;
    // Lift tree slightly when card is open so the greeting never covers the boughs (keep starry headroom on desktop!)
    const isTallDesktop = window.innerWidth >= 720 && window.innerHeight >= 680;
    scene.setVerticalBias(noteVisible ? (isTallDesktop ? 0.41 : 0.37) : 0.49);
  }
}

function igniteCard() {
  if (ignited) return;
  ignited = true;
  noteVisible = true;
  scene.ignite();
  if (!isPreviewIntro) {
    audio.ringWelcomeChime();
    setTimeout(() => {
      audio.start({ delaySec: 0.05 });
      syncUI();
    }, 340);
  }
  syncUI();
}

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

document.getElementById('btn-chime').addEventListener('click', () => {
  audio.ringWelcomeChime();
  scene.spawnSparkBurst();
  scene.pulseBeat(0.75);
});

document.getElementById('btn-preset').addEventListener('click', () => {
  const idx = PRESET_OPTIONS.findIndex((p) => p.id === scene.state.preset);
  const next = PRESET_OPTIONS[(idx + 1) % PRESET_OPTIONS.length];
  scene.applyPreset(next.id);
  scene.spawnSparkBurst();
});

btnToggleNote.addEventListener('click', () => {
  noteVisible = !noteVisible;
  syncUI();
});

btnMinimizeNote.addEventListener('click', () => {
  noteVisible = false;
  syncUI();
});

restoreBtn.addEventListener('click', () => {
  noteVisible = true;
  syncUI();
});

// Keyboard ergonomics on desktop
window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT')) return;
  if (!ignited && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    igniteCard();
    return;
  }
  if (!ignited) return;
  const k = e.key.toLowerCase();
  if (k === 'm') {
    if (audio.playing) audio.stop(); else audio.start();
    syncUI();
  } else if (k === 'b') {
    audio.ringWelcomeChime();
    scene.spawnSparkBurst();
  } else if (k === 'h') {
    noteVisible = !noteVisible;
    syncUI();
  }
});

// Listen for live config updates when embedded inside /create preview iframe
window.addEventListener('message', (e) => {
  if (!e.data || e.data.type !== 'preview-mode') return;
  if (e.data.mode === 'intro') {
    ignited = false;
    scene.setIgnitedImmediate(false);
    syncUI();
  } else if (e.data.mode === 'lit') {
    ignited = true;
    noteVisible = true;
    scene.setIgnitedImmediate(true);
    syncUI();
  }
});

syncUI();
