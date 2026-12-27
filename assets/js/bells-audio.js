/**
 * Физический Web Audio синтезатор настоящих рождественских колокольчиков,
 * бронзового карильона, бубенцов и оркестра. «Зимние чары» — стереозапись.
 */

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

function addChordPad(ev, beat, dur, notes, vel = 0.6) {
  for (let i = 0; i < notes.length; i++) ev.push([beat, dur, notes[i], 'pad', vel]);
}

function addArp(ev, beat, step, notes, vel = 0.55) {
  for (let i = 0; i < notes.length; i++) {
    ev.push([beat + i * step, step * 2.2, notes[i], 'harp', vel * (0.85 + 0.15 * Math.sin(i * 1.1))]);
  }
}

function buildShchedryk() {
  const ev = [];
  const ost = (b, vel = 0.85, oct = 0) => {
    ev.push([b + 0.0, 0.95, 70 + oct, 'celesta', vel]);
    ev.push([b + 1.0, 0.48, 69 + oct, 'celesta', vel * 0.84]);
    ev.push([b + 1.5, 0.48, 70 + oct, 'celesta', vel * 0.92]);
    ev.push([b + 2.0, 0.95, 67 + oct, 'celesta', vel * 0.86]);
  };
  const upperOst = (b, vel = 0.94) => {
    ev.push([b + 0.0, 0.95, 74, 'celesta', vel]);
    ev.push([b + 1.0, 0.48, 72, 'celesta', vel * 0.85]);
    ev.push([b + 1.5, 0.48, 74, 'celesta', vel * 0.92]);
    ev.push([b + 2.0, 0.95, 70, 'celesta', vel * 0.86]);
  };

  ost(0, 0.72);
  ost(3, 0.78); addArp(ev, 3, 0.5, [55, 62, 67, 70, 67, 62], 0.36);
  ost(6, 0.84); ev.push([6, 2.9, 43, 'bass', 0.62]); addArp(ev, 6, 0.5, [55, 58, 62, 67, 62, 58], 0.46); addChordPad(ev, 6, 3.0, [55, 58, 62], 0.40);
  ost(9, 0.88); ev.push([9, 2.9, 41, 'bass', 0.64]); addArp(ev, 9, 0.5, [53, 58, 62, 65, 62, 58], 0.48); addChordPad(ev, 9, 3.0, [53, 57, 62], 0.44);

  const desc = [
    { bass: 43, pad: [55, 58, 62], arp: [55, 62, 67, 70, 67, 62] },
    { bass: 41, pad: [53, 57, 60], arp: [53, 60, 65, 69, 65, 60] },
    { bass: 39, pad: [51, 55, 58], arp: [51, 58, 63, 67, 63, 58] },
    { bass: 38, pad: [50, 54, 57], arp: [50, 57, 62, 66, 62, 57] },
  ];
  for (let i = 0; i < 4; i++) {
    const b = 12 + i * 3;
    ost(b, 0.94); ev.push([b, 2.9, desc[i].bass, 'bass', 0.84]);
    addChordPad(ev, b, 3.0, desc[i].pad, 0.58); addArp(ev, b, 0.5, desc[i].arp, 0.52);
    ev.push([b + 1.0, 0.2, 0, 'bell', 0.36], [b + 2.0, 0.2, 0, 'bell', 0.28]);
  }

  for (let i = 0; i < 2; i++) {
    const b = 24 + i * 3;
    upperOst(b, 0.96); ost(b, 0.56);
    ev.push([b, 2.9, 43, 'bass', 0.88]); addChordPad(ev, b, 3.0, [55, 58, 62], 0.65); addArp(ev, b, 0.5, [55, 62, 67, 74, 67, 62], 0.50);
    ev.push([b + 0.0, 0.2, 0, 'bell', 0.42], [b + 1.5, 0.2, 0, 'bell', 0.30]);
  }

  ev.push([30.0, 0.95, 79, 'celesta', 1.0], [31.0, 0.48, 79, 'celesta', 0.92], [31.5, 0.48, 79, 'celesta', 0.92], [32.0, 0.48, 77, 'celesta', 0.90], [32.5, 0.48, 75, 'celesta', 0.90], [30.0, 2.9, 39, 'bass', 0.92]);
  addChordPad(ev, 30, 3.0, [51, 55, 58, 63], 0.72); addArp(ev, 30, 0.5, [51, 58, 63, 67, 70, 67], 0.54);
  ev.push([30.0, 0.2, 0, 'bell', 0.52], [31.0, 0.2, 0, 'bell', 0.36], [32.0, 0.2, 0, 'bell', 0.36]);

  ev.push([33.0, 0.95, 74, 'celesta', 0.98], [34.0, 0.48, 74, 'celesta', 0.90], [34.5, 0.48, 74, 'celesta', 0.90], [35.0, 0.48, 72, 'celesta', 0.88], [35.5, 0.48, 70, 'celesta', 0.88], [33.0, 2.9, 38, 'bass', 0.90]);
  addChordPad(ev, 33, 3.0, [50, 57, 62, 65], 0.68); addArp(ev, 33, 0.5, [50, 57, 62, 65, 69, 65], 0.54);
  ev.push([33.0, 0.2, 0, 'bell', 0.48], [34.0, 0.2, 0, 'bell', 0.34], [35.0, 0.2, 0, 'bell', 0.34]);

  ev.push([36.0, 0.95, 72, 'celesta', 0.95], [37.0, 0.48, 72, 'celesta', 0.88], [37.5, 0.48, 72, 'celesta', 0.88], [38.0, 0.48, 74, 'celesta', 0.90], [38.5, 0.48, 72, 'celesta', 0.88], [36.0, 2.9, 36, 'bass', 0.90]);
  addChordPad(ev, 36, 3.0, [48, 55, 60, 63], 0.66); addArp(ev, 36, 0.5, [48, 55, 60, 63, 67, 63], 0.52);
  ev.push([36.0, 0.2, 0, 'bell', 0.44], [37.5, 0.2, 0, 'bell', 0.32]);

  ost(39, 0.94); ost(39, 0.46, 12);
  ev.push([39.0, 2.9, 43, 'bass', 0.88]); addChordPad(ev, 39, 3.0, [55, 58, 62], 0.62); addArp(ev, 39, 0.5, [55, 62, 67, 70, 67, 62], 0.50);

  const run = [62, 64, 66, 67, 69, 70];
  for (let i = 0; i < run.length; i++) {
    ev.push([42.0 + i * 0.5, 0.52, run[i], 'celesta', 0.85 + i * 0.03]);
    ev.push([42.0 + i * 0.5, 0.52, run[i] + 12, 'harp', 0.40 + i * 0.03]);
  }
  ev.push([42.0, 2.9, 38, 'bass', 0.84]); addChordPad(ev, 42, 3.0, [50, 54, 57, 62], 0.60);
  ev.push([45.0, 0.95, 72, 'celesta', 0.96], [46.0, 0.48, 70, 'celesta', 0.90], [46.5, 0.48, 69, 'celesta', 0.88], [47.0, 1.0, 67, 'celesta', 0.92]);
  ev.push([45.0, 1.9, 38, 'bass', 0.84], [47.0, 1.0, 43, 'bass', 0.86]);
  addChordPad(ev, 45, 2.0, [50, 54, 57], 0.58); addChordPad(ev, 47, 1.0, [55, 58, 62], 0.60);
  ev.push([47.0, 0.2, 0, 'bell', 0.46]);

  return { id: 'shchedryk', bpm: 152, lengthBeats: 48, events: ev };
}

function buildBellChimes() {
  const ev = [];
  const melody = [
    [79, 0.5], [83, 0.5], [86, 0.5], [91, 0.5], [90, 0.5], [86, 0.5], [83, 1.5], [86, 1.5],
    [88, 1.0], [86, 0.5], [83, 0.5], [81, 1.0], [79, 1.5], [76, 1.5],
    [81, 0.5], [83, 0.5], [84, 0.5], [86, 0.5], [88, 0.5], [90, 0.5], [91, 2.0], [86, 1.0],
    [88, 1.0], [84, 1.0], [79, 1.0], [86, 1.0], [83, 1.0], [79, 1.0],
    [84, 1.0], [81, 1.0], [76, 1.0], [83, 0.5], [81, 0.5], [79, 0.5], [78, 0.5], [81, 0.5], [86, 0.5],
    [91, 1.5], [86, 0.5], [83, 0.5], [86, 0.5], [79, 3.0],
  ];
  let cur = 0;
  for (const [m, d] of melody) { ev.push([cur, Math.min(2.6, d * 1.4), m, 'celesta', 0.92]); cur += d; }
  const bars = [
    { bass: 43, pad: [55, 59, 62], arp: [67, 71, 74, 79, 74, 71] },
    { bass: 43, pad: [55, 59, 62], arp: [67, 74, 79, 83, 79, 74] },
    { bass: 40, pad: [52, 55, 59], arp: [64, 67, 71, 76, 71, 67] },
    { bass: 48, pad: [60, 64, 67], arp: [60, 64, 67, 72, 67, 64] },
    { bass: 50, pad: [57, 62, 66], arp: [62, 66, 69, 74, 69, 66] },
    { bass: 43, pad: [55, 59, 62], arp: [67, 71, 74, 79, 83, 79] },
    { bass: 48, pad: [60, 64, 67], arp: [60, 67, 72, 76, 72, 67] },
    { bass: 47, pad: [55, 59, 62], arp: [59, 67, 71, 74, 71, 67] },
    { bass: 45, pad: [57, 60, 64], arp: [60, 64, 69, 72, 69, 64] },
    { bass: 50, pad: [57, 62, 66], arp: [62, 66, 69, 72, 69, 66] },
    { bass: 43, pad: [55, 59, 62], arp: [67, 71, 74, 79, 83, 86] },
    { bass: 43, pad: [55, 59, 62], arp: [71, 74, 79, 83, 86, 91] },
  ];
  for (let bar = 0; bar < bars.length; bar++) {
    const b = bar * 3, h = bars[bar];
    ev.push([b, 2.9, h.bass, 'bass', 0.84]);
    addChordPad(ev, b, 3.0, h.pad, 0.48);
    addArp(ev, b, 0.5, h.arp, 0.56);
    ev.push([b + 1.0, 0.2, 0, 'bell', 0.36], [b + 2.0, 0.2, 0, 'bell', 0.30]);
  }
  return { id: 'chimes', bpm: 138, lengthBeats: cur, events: ev };
}

function buildSilentNight() {
  const ev = [];
  const melody = [
    [79, 3], [81, 1], [79, 2], [76, 6], [79, 3], [81, 1], [79, 2], [76, 6],
    [86, 4], [86, 2], [83, 6], [84, 4], [84, 2], [79, 6],
    [81, 4], [81, 2], [84, 3], [83, 1], [81, 2], [79, 3], [81, 1], [79, 2], [76, 6],
    [81, 4], [81, 2], [84, 3], [83, 1], [81, 2], [79, 3], [81, 1], [79, 2], [76, 6],
    [86, 4], [86, 2], [89, 3], [86, 1], [83, 2], [84, 6], [88, 6],
    [84, 3], [79, 1], [76, 2], [79, 3], [77, 1], [74, 2], [72, 12],
  ];
  let cur = 0;
  for (const [m, d] of melody) { ev.push([cur, Math.min(d * 0.96, 5.5), m, 'celesta', 0.88]); cur += d; }
  const C1 = { bass: 48, pad: [60, 64, 67], arp: [48, 55, 60, 64, 60, 55] };
  const C2 = { bass: 48, pad: [60, 64, 67], arp: [48, 55, 60, 64, 67, 64] };
  const G1 = { bass: 43, pad: [55, 59, 62, 65], arp: [43, 50, 55, 59, 62, 59] };
  const G2 = { bass: 43, pad: [55, 59, 62, 65], arp: [43, 50, 55, 59, 65, 62] };
  const F1 = { bass: 41, pad: [53, 57, 60], arp: [41, 48, 53, 57, 60, 57] };
  const F2 = { bass: 41, pad: [53, 57, 60], arp: [41, 48, 53, 57, 65, 60] };
  const Am = { bass: 45, pad: [57, 60, 64], arp: [45, 52, 57, 60, 64, 69] };
  const Cend = { bass: 48, pad: [60, 64, 67], arp: [64, 67, 72, 76, 72, 67] };
  const seq = [C1, C2, C1, C2, G1, G2, C2, C1, F1, F2, C2, C1, F1, F2, C2, C1, G1, G2, C2, Am, C1, G1, C2, Cend];
  for (let bar = 0; bar < seq.length; bar++) {
    const b = bar * 6, h = seq[bar];
    ev.push([b, 5.8, h.bass, 'bass', 0.72]); addChordPad(ev, b, 6.0, h.pad, 0.58); addArp(ev, b, 1.0, h.arp, 0.54);
  }
  return { id: 'silent_night', bpm: 162, lengthBeats: cur, events: ev };
}

function buildYolochka() {
  const ev = [];
  const melody = [
    [72, 0.5], [81, 0.5], [81, 0.5], [79, 0.5], [81, 0.5], [77, 0.5], [72, 0.5], [72, 0.5],
    [72, 0.5], [81, 0.5], [81, 0.5], [82, 0.5], [79, 0.5], [84, 1.5],
    [84, 0.5], [74, 0.5], [74, 0.5], [82, 0.5], [82, 0.5], [81, 0.5], [79, 0.5], [77, 0.5],
    [72, 0.5], [81, 0.5], [81, 0.5], [79, 0.5], [81, 0.5], [77, 1.5],
    [84, 0.5], [74, 0.5], [74, 0.5], [82, 0.5], [82, 0.5], [81, 0.5], [79, 0.5], [77, 0.5],
    [72, 0.5], [81, 0.5], [81, 0.5], [79, 0.5], [81, 0.5], [77, 1.5],
  ];
  let cur = 0;
  for (const [m, d] of melody) {
    ev.push([cur, d * 0.94, m, 'celesta', 0.90]);
    if (cur >= 16) ev.push([cur, d * 0.9, m - 12, 'harp', 0.36]);
    cur += d;
  }
  const chords = [
    { b: 0.5, d: 2.0, bass: 41, pad: [53, 57, 60], arp: [53, 60, 65, 69] },
    { b: 2.5, d: 2.0, bass: 41, pad: [53, 57, 60], arp: [53, 60, 65, 60] },
    { b: 4.5, d: 1.0, bass: 41, pad: [53, 57, 60], arp: [53, 60] },
    { b: 5.5, d: 1.0, bass: 43, pad: [55, 58, 62], arp: [55, 62] },
    { b: 6.5, d: 1.5, bass: 48, pad: [60, 64, 67], arp: [48, 55, 64] },
    { b: 8.5, d: 2.0, bass: 46, pad: [58, 62, 65], arp: [58, 62, 65, 70] },
    { b: 10.5, d: 2.0, bass: 41, pad: [53, 57, 60], arp: [53, 57, 60, 65] },
    { b: 12.5, d: 1.0, bass: 41, pad: [53, 57, 60], arp: [53, 60] },
    { b: 13.5, d: 1.0, bass: 48, pad: [55, 60, 64], arp: [48, 55] },
    { b: 14.5, d: 1.5, bass: 41, pad: [53, 57, 60], arp: [53, 60, 65] },
    { b: 16.5, d: 2.0, bass: 46, pad: [58, 62, 65], arp: [58, 62, 65, 70] },
    { b: 18.5, d: 2.0, bass: 41, pad: [53, 57, 60], arp: [53, 57, 60, 65] },
    { b: 20.5, d: 1.0, bass: 41, pad: [53, 57, 60], arp: [53, 60] },
    { b: 21.5, d: 1.0, bass: 48, pad: [55, 60, 64], arp: [48, 55] },
    { b: 22.5, d: 1.5, bass: 41, pad: [53, 57, 60], arp: [53, 60, 65] },
  ];
  for (const c of chords) {
    ev.push([c.b, c.d * 0.94, c.bass, 'bass', 0.72]); addChordPad(ev, c.b, c.d, c.pad, 0.50); addArp(ev, c.b, 0.5, c.arp, 0.46);
    if (c.d >= 1.5) ev.push([c.b + 0.5, 0.2, 0, 'bell', 0.30]);
  }
  return { id: 'yolochka', bpm: 104, lengthBeats: cur, events: ev };
}

function buildJingleBells() {
  const ev = [];
  const melody = [
    [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2],
    [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4],
    [77, 1], [77, 1], [77, 1.5], [77, 0.5], [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5],
    [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2],
    [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2],
    [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4],
    [77, 1], [77, 1], [77, 1.5], [77, 0.5], [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5],
    [79, 1], [79, 1], [77, 1], [74, 1], [72, 4],
  ];
  let cur = 0;
  for (const [m, d] of melody) { ev.push([cur, d * 0.92, m, 'celesta', 0.92]); cur += d; }
  const barChords = [
    [48, 55, [60, 64, 67]], [48, 55, [60, 64, 67]], [48, 52, [60, 64, 67]], [48, 55, [60, 64, 67]],
    [41, 48, [53, 57, 60]], [48, 55, [60, 64, 67]], [50, 57, [57, 62, 66]], [43, 50, [55, 59, 62]],
    [48, 55, [60, 64, 67]], [48, 55, [60, 64, 67]], [48, 52, [60, 64, 67]], [48, 55, [60, 64, 67]],
    [41, 48, [53, 57, 60]], [48, 55, [60, 64, 67]], [43, 50, [55, 59, 65]], [48, 55, [60, 64, 67]],
  ];
  for (let bar = 0; bar < barChords.length; bar++) {
    const [b1, b2, pad] = barChords[bar], s = bar * 4;
    ev.push([s + 0, 1.8, b1, 'bass', 0.78], [s + 2, 1.8, b2, 'bass', 0.72]);
    addChordPad(ev, s, 4.0, pad, 0.48); addArp(ev, s, 1.0, [pad[0], pad[1], pad[2], pad[1]], 0.46);
    ev.push([s + 0.0, 0.2, 0, 'bell', 0.36], [s + 1.0, 0.2, 0, 'bell', 0.56], [s + 2.0, 0.2, 0, 'bell', 0.36], [s + 3.0, 0.2, 0, 'bell', 0.56]);
  }
  return { id: 'jingle', bpm: 150, lengthBeats: 64, events: ev };
}

const TRACK_MAP = {};
for (const tr of [buildShchedryk(), buildBellChimes(), buildSilentNight(), buildYolochka(), buildJingleBells()]) {
  tr.events.sort((a, b) => a[0] - b[0]);
  TRACK_MAP[tr.id] = tr;
}

export class BellsAudioEngine {
  constructor({ onBeat, onFallback } = {}) {
    this.onBeat = onBeat || (() => {});
    this.onFallback = onFallback;
    this.ctx = null;
    this.master = null;
    this.dry = null;
    this.reverbSend = null;
    this.noiseBuf = null;
    this.magic = new Map();
    this.playing = false;
    this.trackId = 'shchedryk';
    this.soundMode = 'bells';
    this.volume = 0.85;
    this.timer = null;
    this.loopStartTime = 0;
    this.nextLoop = 0;
    this.nextIdx = 0;
  }

  _createHallImpulse(ac, seconds = 2.8, decay = 2.5) {
    const sr = ac.sampleRate, len = Math.floor(sr * seconds);
    const buf = ac.createBuffer(2, len, sr);
    const earlyL = [[0.013, 0.34], [0.029, 0.24], [0.047, 0.17], [0.071, 0.11]];
    const earlyR = [[0.019, 0.32], [0.037, 0.22], [0.058, 0.15], [0.083, 0.10]];
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const raw = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
        lp += (raw - lp) * (0.42 - 0.34 * t);
        const fadeIn = i < sr * 0.032 ? (i / (sr * 0.032)) : 1.0;
        data[i] = lp * fadeIn * 0.72;
      }
      const taps = ch === 0 ? earlyL : earlyR;
      for (const [sec, amp] of taps) {
        const idx = Math.floor(sec * sr);
        for (let k = 0; k < 24 && idx + k < len; k++) {
          data[idx + k] += amp * (1 - k / 24) * (k === 0 ? 1 : (Math.random() * 0.35));
        }
      }
    }
    return buf;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ac = new AudioCtx();
    this.ctx = ac;

    const master = ac.createGain();
    master.gain.value = 0.0001;
    const warmShelf = ac.createBiquadFilter();
    warmShelf.type = 'lowshelf'; warmShelf.frequency.value = 220; warmShelf.gain.value = 2.0;
    const airRoll = ac.createBiquadFilter();
    airRoll.type = 'lowpass'; airRoll.frequency.value = 10500;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -13; comp.knee.value = 16; comp.ratio.value = 2.8;

    master.connect(warmShelf); warmShelf.connect(airRoll); airRoll.connect(comp); comp.connect(ac.destination);

    const reverbSend = ac.createGain();
    reverbSend.gain.value = 0.56;
    const convolver = ac.createConvolver();
    convolver.buffer = this._createHallImpulse(ac, 2.8, 2.4);
    const revFilter = ac.createBiquadFilter();
    revFilter.type = 'lowpass'; revFilter.frequency.value = 4600;
    reverbSend.connect(convolver); convolver.connect(revFilter); revFilter.connect(master);

    const nLen = Math.floor(ac.sampleRate * 0.20);
    const nBuf = ac.createBuffer(1, nLen, ac.sampleRate);
    const nd = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) nd[i] = Math.random() * 2 - 1;

    this.master = master;
    this.effectReverb = reverbSend;
    this._openMusicBus();
    this.noiseBuf = nBuf;
  }

  _openMusicBus() {
    this.dry = this.ctx.createGain();
    this.dry.connect(this.master);
    this.reverbSend = this.ctx.createGain();
    // Из зала возвращаем только середину, оставляя низ ясным.
    const cut = this.ctx.createBiquadFilter();
    cut.type = 'highpass';
    cut.frequency.value = 220;
    this.reverbSend.connect(cut).connect(this.effectReverb);
    this._mixMusic();
  }

  _fadeMusic() {
    clearInterval(this.timer);
    this.timer = null;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.recording?.stop(now + .18);
    this.recording = null;
    // Ноты уже могли быть запланированы на несколько кадров вперёд.
    for (const node of [this.dry, this.reverbSend]) {
      node.gain.setTargetAtTime(0, now, .035);
      setTimeout(() => node.disconnect(), 200);
    }
    this._openMusicBus();
  }

  _connectWithPan(node, panVal, dryGain = 1.0, revGain = 0.45, effect = false) {
    const ac = this.ctx;
    let out = node;
    if (typeof ac.createStereoPanner === 'function') {
      const pan = ac.createStereoPanner();
      pan.pan.value = Math.max(-0.75, Math.min(0.75, panVal));
      node.connect(pan);
      out = pan;
    }
    const output = effect ? this.master : this.dry;
    if (dryGain > 0) {
      if (dryGain === 1.0) out.connect(output);
      else {
        const dg = ac.createGain(); dg.gain.value = dryGain;
        out.connect(dg); dg.connect(output);
      }
    }
    if (revGain > 0) {
      const rg = ac.createGain(); rg.gain.value = revGain;
      out.connect(rg); rg.connect(effect ? this.effectReverb : this.reverbSend);
    }
  }

  _playPhysicalBell(t0, vel, cfg) {
    const ac = this.ctx;
    const { f, gain, decay, panPos, revAmt, fmRatio, fmDepth, fmDecay, clapperGain, partials, lpStart, lpEnd } = cfg;

    const bus = ac.createGain();
    const airLP = ac.createBiquadFilter();
    airLP.type = 'lowpass';
    airLP.frequency.setValueAtTime(Math.min(11500, lpStart), t0);
    airLP.frequency.exponentialRampToValueAtTime(Math.max(700, lpEnd), t0 + Math.min(1.4, decay * 0.6));
    bus.connect(airLP);

    const carA = ac.createOscillator();
    carA.type = 'sine';
    carA.frequency.setValueAtTime(f, t0);
    const gA = ac.createGain();
    gA.gain.setValueAtTime(0.0001, t0);
    gA.gain.linearRampToValueAtTime(gain * 0.72, t0 + 0.0022);
    gA.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    carA.connect(gA); gA.connect(bus);

    if (fmDepth > 0 && f * fmRatio < 12000) {
      const mod = ac.createOscillator();
      mod.type = 'sine';
      mod.frequency.setValueAtTime(f * fmRatio, t0);
      const modG = ac.createGain();
      // У высоких колокольчиков мягче атака и меньше металлического призвука.
      modG.gain.setValueAtTime(Math.min(f, 680) * fmDepth * .84, t0);
      modG.gain.exponentialRampToValueAtTime(0.01, t0 + fmDecay);
      mod.connect(modG);
      modG.connect(carA.frequency);
      mod.start(t0);
      mod.stop(t0 + fmDecay + 0.03);
    }
    carA.start(t0); carA.stop(t0 + decay + 0.05);

    const carB = ac.createOscillator();
    carB.type = 'sine';
    carB.frequency.setValueAtTime(f * 1.00145, t0);
    const gB = ac.createGain();
    const decB = decay * 0.94;
    gB.gain.setValueAtTime(0.0001, t0);
    gB.gain.linearRampToValueAtTime(gain * 0.50, t0 + 0.004);
    gB.gain.exponentialRampToValueAtTime(0.0001, t0 + decB);
    carB.connect(gB);
    this._connectWithPan(gB, panPos + (panPos >= 0 ? -0.18 : 0.18), 0.85, revAmt);
    carB.start(t0); carB.stop(t0 + decB + 0.05);

    for (let i = 0; i < partials.length; i++) {
      const [ratio, relAmp, relDec] = partials[i];
      const pf = f * ratio;
      if (pf < 45 || pf > 11800) continue;
      const o = ac.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(pf, t0);
      const g = ac.createGain();
      const d = Math.max(0.045, decay * relDec);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gain * relAmp, t0 + (ratio > 2.2 ? 0.0018 : 0.0035));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g); g.connect(bus);
      o.start(t0); o.stop(t0 + d + 0.04);
    }

    if (clapperGain > 0 && this.noiseBuf) {
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(Math.min(7800, Math.max(2400, f * 4.1)), t0);
      bp.Q.setValueAtTime(5.2, t0);
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.0001, t0);
      ng.gain.linearRampToValueAtTime(clapperGain * vel * .7, t0 + 0.003);
      ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.016);
      const ns = ac.createBufferSource(); ns.buffer = this.noiseBuf;
      ns.connect(bp); bp.connect(ng); ng.connect(bus);
      ns.start(t0); ns.stop(t0 + 0.024);
    }

    this._connectWithPan(airLP, panPos, 1.0, revAmt);
  }

  _pulseAt(time, strength) {
    const output = this.dry;
    setTimeout(() => {
      if (this.dry === output) this.onBeat(strength);
    }, Math.max(0, (time - this.ctx.currentTime) * 1000));
  }

  triggerNote(time, midi, durSec, voice, vel, force = false) {
    const ac = this.ctx;
    if (!ac || (!this.playing && !force)) return;
    const t0 = time + (Math.random() - 0.5) * 0.006;

    if (voice === 'bell') {
      const jingleFreqs = [2940, 3420, 4110, 4680, 5390, 6180, 7250, 8420];
      const shakeOffsets = [0.0, 0.011, 0.023, 0.036, 0.050];
      for (let s = 0; s < shakeOffsets.length; s++) {
        const ts = t0 + shakeOffsets[s] + Math.random() * 0.004;
        const shakeEnv = vel * (1.0 - s * 0.14);
        const sum = ac.createGain(); sum.gain.value = 1.0;

        for (let k = 0; k < 2; k++) {
          const jf = jingleFreqs[(s * 2 + k + Math.floor(Math.random() * 2)) % jingleFreqs.length] + (Math.random() - 0.5) * 45;
          const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(jf, ts);
          const og = ac.createGain(); const dec = 0.11 + Math.random() * 0.09;
          og.gain.setValueAtTime(0.0001, ts); og.gain.linearRampToValueAtTime(0.013 * shakeEnv, ts + 0.002); og.gain.exponentialRampToValueAtTime(0.0001, ts + dec);
          o.connect(og); og.connect(sum); o.start(ts); o.stop(ts + dec + 0.02);
        }

        if (s < 3 && this.noiseBuf) {
          const hp = ac.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.setValueAtTime(6400 + s * 650, ts); hp.Q.setValueAtTime(3.2, ts);
          const ng = ac.createGain();
          ng.gain.setValueAtTime(0.0001, ts); ng.gain.linearRampToValueAtTime(0.019 * shakeEnv, ts + 0.002); ng.gain.exponentialRampToValueAtTime(0.0001, ts + 0.035);
          const ns = ac.createBufferSource(); ns.buffer = this.noiseBuf;
          ns.connect(hp); hp.connect(ng); ng.connect(sum);
          ns.start(ts); ns.stop(ts + 0.045);
        }
        this._connectWithPan(sum, (s % 2 === 0 ? -1 : 1) * (0.18 + Math.random() * 0.28), 0.78, 0.62);
      }
      return;
    }

    const freq = midiToFreq(midi);
    const pan = Math.max(-0.55, Math.min(0.55, (midi - 68) * 0.028));
    const mode = this.soundMode;

    if (mode === 'bells') {
      if (voice === 'celesta') {
        const decay = Math.max(1.6, Math.min(3.8, durSec * 3.1));
        this._playPhysicalBell(t0, vel, {
          f: freq, gain: 0.165 * vel, decay, panPos: pan, revAmt: 1.05,
          fmRatio: 2.756, fmDepth: 1.55 * vel, fmDecay: 0.135, clapperGain: 0.032,
          lpStart: 10500, lpEnd: Math.max(2600, freq * 3.4),
          partials: [[2.000, 0.18, 0.42], [3.001, 0.34, 0.48], [4.180, 0.12, 0.14], [5.404, 0.08, 0.07], [6.760, 0.04, 0.035]],
        });
        this._pulseAt(t0, 0.48 * vel);
        return;
      }
      if (voice === 'harp') {
        const decay = Math.max(0.95, Math.min(2.2, durSec * 2.2));
        this._playPhysicalBell(t0, vel, {
          f: freq, gain: 0.082 * vel, decay, panPos: -pan * 0.9, revAmt: 1.12,
          fmRatio: 2.756, fmDepth: 1.15 * vel, fmDecay: 0.085, clapperGain: 0.018,
          lpStart: 9500, lpEnd: Math.max(2400, freq * 3.0),
          partials: [[3.000, 0.28, 0.36], [5.404, 0.08, 0.05]],
        });
        return;
      }
      if (voice === 'bass') {
        const decay = Math.max(1.8, Math.min(3.8, durSec * 2.3));
        this._playPhysicalBell(t0, vel, {
          f: freq * 2, gain: 0.125 * vel, decay, panPos: 0, revAmt: 0.85,
          fmRatio: 2.756, fmDepth: 1.25 * vel, fmDecay: 0.12, clapperGain: 0.014,
          lpStart: 4200, lpEnd: 1150,
          partials: [[0.500, 0.92, 1.05], [1.498, 0.20, 0.46], [2.000, 0.30, 0.34], [3.000, 0.14, 0.18]],
        });
        return;
      }
      if (voice === 'pad') {
        const g = ac.createGain(), filt = ac.createBiquadFilter();
        filt.type = 'lowpass'; filt.frequency.setValueAtTime(760, t0);
        const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(freq, t0);
        const att = Math.min(0.45, durSec * 0.42), rel = Math.max(0.7, durSec * 0.6);
        const peak = 0.011 * vel;
        g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(peak, t0 + att);
        g.gain.setValueAtTime(peak * 0.85, t0 + durSec); g.gain.exponentialRampToValueAtTime(0.0001, t0 + durSec + rel);
        o.connect(filt); filt.connect(g);
        this._connectWithPan(g, (Math.random() - 0.5) * 0.4, 0.3, 1.0);
        o.start(t0); o.stop(t0 + durSec + rel + 0.05);
        return;
      }
    }

    if (mode === 'carillon') {
      if (voice === 'pad') return;
      const isLead = voice === 'celesta', isBass = voice === 'bass';
      const fCar = isBass ? freq * 2 : freq;
      const decay = isLead ? Math.max(2.0, Math.min(4.2, durSec * 3.4)) : (isBass ? Math.max(2.2, durSec * 2.4) : Math.max(1.1, durSec * 2.2));
      this._playPhysicalBell(t0, vel, {
        f: fCar, gain: (isLead ? 0.16 : (isBass ? 0.14 : 0.075)) * vel, decay,
        panPos: isBass ? 0 : (isLead ? pan : -pan * 0.85), revAmt: 1.25,
        fmRatio: 2.0, fmDepth: (isLead ? 2.1 : 1.5) * vel, fmDecay: 0.18, clapperGain: isLead ? 0.036 : 0.016,
        lpStart: isBass ? 3600 : 7800, lpEnd: isBass ? 900 : 2100,
        partials: [[0.500, isBass ? 0.95 : 0.32, 1.12], [1.189, isLead ? 0.12 : 0.06, 0.24], [1.498, 0.22, 0.42], [2.000, 0.44, 0.52], [2.996, 0.16, 0.22], [4.010, 0.09, 0.09]],
      });
      if (isLead) {
        this._pulseAt(t0, 0.52 * vel);
      }
      return;
    }

    // 'orchestra' mode
    if (voice === 'celesta') {
      const out = ac.createGain(), decay = Math.max(0.7, Math.min(2.2, durSec * 2.5));
      const o1a = ac.createOscillator(), o1b = ac.createOscillator(), o2 = ac.createOscillator(), o3 = ac.createOscillator();
      o1a.type = 'sine'; o1a.frequency.setValueAtTime(freq * 0.9993, t0);
      o1b.type = 'sine'; o1b.frequency.setValueAtTime(freq * 1.0007, t0);
      o2.type = 'triangle'; o2.frequency.setValueAtTime(freq * 2.001, t0);
      o3.type = 'sine'; o3.frequency.setValueAtTime(freq * 3.98, t0);
      const g1 = ac.createGain(), g2 = ac.createGain(), g3 = ac.createGain();
      g1.gain.setValueAtTime(0.0001, t0); g1.gain.linearRampToValueAtTime(0.115 * vel, t0 + 0.007); g1.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      g2.gain.setValueAtTime(0.0001, t0); g2.gain.linearRampToValueAtTime(0.044 * vel, t0 + 0.005); g2.gain.exponentialRampToValueAtTime(0.0001, t0 + decay * 0.42);
      g3.gain.setValueAtTime(0.0001, t0); g3.gain.linearRampToValueAtTime(0.017 * vel, t0 + 0.003); g3.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
      o1a.connect(g1); o1b.connect(g1); g1.connect(out); o2.connect(g2); g2.connect(out); o3.connect(g3); g3.connect(out);
      this._connectWithPan(out, pan, 1.0, 0.88);
      const stopAt = t0 + decay + 0.06;
      o1a.start(t0); o1b.start(t0); o2.start(t0); o3.start(t0);
      o1a.stop(stopAt); o1b.stop(stopAt); o2.stop(stopAt); o3.stop(stopAt);
      this._pulseAt(t0, 0.42 * vel);
    } else if (voice === 'harp') {
      const osc = ac.createOscillator(), filt = ac.createBiquadFilter(), g = ac.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(freq, t0);
      const decay = Math.max(0.55, Math.min(1.6, durSec * 1.9));
      filt.type = 'lowpass'; filt.frequency.setValueAtTime(Math.min(4400, freq * 5.2), t0); filt.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.3), t0 + decay * 0.72);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.095 * vel, t0 + 0.009); g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      osc.connect(filt); filt.connect(g);
      this._connectWithPan(g, -pan * 0.85, 0.78, 0.95);
      osc.start(t0); osc.stop(t0 + decay + 0.05);
    } else if (voice === 'pad') {
      const g = ac.createGain(), filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.Q.setValueAtTime(0.7, t0);
      const o1 = ac.createOscillator(), o2 = ac.createOscillator();
      o1.type = 'sawtooth'; o1.frequency.setValueAtTime(freq * 0.9968, t0);
      o2.type = 'sawtooth'; o2.frequency.setValueAtTime(freq * 1.0032, t0);
      const att = Math.min(0.34, durSec * 0.36), rel = Math.max(0.55, durSec * 0.55);
      filt.frequency.setValueAtTime(520, t0); filt.frequency.linearRampToValueAtTime(1480, t0 + att * 1.35); filt.frequency.exponentialRampToValueAtTime(480, t0 + durSec + rel);
      const peak = 0.025 * vel;
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(peak, t0 + att); g.gain.setValueAtTime(peak * 0.88, t0 + durSec); g.gain.exponentialRampToValueAtTime(0.0001, t0 + durSec + rel);
      o1.connect(filt); o2.connect(filt); filt.connect(g);
      this._connectWithPan(g, pan * .8, .8, .84);
      const stopAt = t0 + durSec + rel + 0.06;
      o1.start(t0); o2.start(t0); o1.stop(stopAt); o2.stop(stopAt);
    } else if (voice === 'bass') {
      const o1 = ac.createOscillator(), o2 = ac.createOscillator(), filt = ac.createBiquadFilter(), g = ac.createGain(), g2 = ac.createGain();
      o1.type = 'sine'; o1.frequency.setValueAtTime(freq, t0);
      o2.type = 'triangle'; o2.frequency.setValueAtTime(freq * 2, t0);
      g2.gain.value = 0.24; filt.type = 'lowpass'; filt.frequency.setValueAtTime(520, t0);
      const decay = Math.max(0.65, durSec * 1.35);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.16 * vel, t0 + 0.020); g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      o1.connect(filt); o2.connect(g2); g2.connect(filt); filt.connect(g);
      this._connectWithPan(g, 0, 1.0, 0.28);
      const stopAt = t0 + decay + 0.06;
      o1.start(t0); o2.start(t0); o1.stop(stopAt); o2.stop(stopAt);
    }
  }

  _ensureUnlocked() {
    this.init();
    if (!this.ctx) return null;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const now = this.ctx.currentTime;
    if (!this.playing) {
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(0.0001, this.volume), now);
    }
    return now;
  }

  playIgnitionSound(arrival) {
    const now = this._ensureUnlocked();
    if (now === null) return;
    const { tone } = this._magicVoice('ignition', now);
    if (arrival) {
      // Положение колокольчиков следует за двумя световыми дорожками.
      [55, 62, 71].forEach((note, i) => tone(.08*i, note, .046, arrival+.45, (i-1)*.32, true));
      [67, 74, 79, 83, 81, 86, 91, 95, 93, 98].forEach((note, i) => {
        const u = i/10;
        const pan = .68*Math.sin(14*u-1.1)*(1-u);
        tone(u*arrival, note, .11-.05*u, 1.7, pan);
        tone(u*arrival+.1, note+12, .031, .86, -pan);
      });
    }
    [67, 74, 83, 91].forEach((note, i) => tone(arrival+.04*i, note, .095, 2.3-i*.15, (i-1.5)*.17));
  }

  ringWelcomeChime() {
    const now = this._ensureUnlocked();
    if (now === null) return;
    const notes = [74, 79, 83, 86, 91];
    notes.forEach((m, i) => this.triggerNote(now + 0.015 + i * 0.075, m, 2.0, 'celesta', 0.85, true));
    this.triggerNote(now + 0.06, 0, 0.25, 'bell', 0.72, true);
  }

  /** Проиграть отдельную ноту колокольчика по высоте ветки (normHeight 0..1 -> G-пентатоника) */
  ringOrnamentBell(normHeight = 0.5) {
    const now = this._ensureUnlocked();
    if (now === null) return;
    // Гармоничная G-мажорная пентатоника от G4 до G6 — всегда звучит красиво!
    const scale = [67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91];
    const idx = Math.max(0, Math.min(scale.length - 1, Math.round(normHeight * (scale.length - 1))));
    this.triggerNote(now + 0.008, scale[idx], 1.8, 'celesta', 0.82, true);
    this.triggerNote(now + 0.016, 0, 0.15, 'bell', 0.30, true);
  }

  glass(id, height) {
    const now = this._ensureUnlocked();
    if (now === null) return;
    const { tone } = this._magicVoice('glass-' + id % 5, now);
    const pitch = [72, 74, 76, 79, 81, 83][id % 6] + (height > 2.35 ? 12 : 0);
    const pan = .42 * Math.sin(id * 3.7);
    tone(0, pitch, .14, 1.15 + .45*Math.sin(id), pan);
    tone(.012, pitch + 12 + .17*Math.cos(id*2), .058, .78, pan);
  }

  midnight() {
    const now = this._ensureUnlocked();
    if (now === null) return;
    const { tone } = this._magicVoice('midnight', now);
    for (let i = 0; i < 12; i++) {
      const t = i * 1.25;
      tone(t, 48, .19, 5, .24);
      tone(t, 60.12, .115, 3.5, -.24);
      tone(t, 67.2, .07, 2, 0);
      tone(t, 82.5, .04, .45, 0);
    }
  }

  fireplace(enabled) {
    if (this.fire && !enabled) {
      this.fire.stop();
      this.fire = null;
    }
    if (!enabled || this.fire || !this.playing || !this.ctx) return;
    const ac = this.ctx;
    const buffer = ac.createBuffer(1, ac.sampleRate*13, ac.sampleRate);
    const data = buffer.getChannelData(0);
    let rumble = 0, pop = 0;
    const decay = Math.exp(-105/ac.sampleRate);
    for (let i = 0; i < data.length; i++) {
      const noise = Math.random()*2-1;
      rumble += .025*(noise-rumble);
      if (Math.random() < 8/ac.sampleRate) pop = Math.random()**3*.15;
      data[i] = rumble*.19 + pop*noise;
      pop *= decay;
    }
    const fire = ac.createBufferSource();
    fire.buffer = buffer;
    fire.loop = true;
    const filter = ac.createBiquadFilter();
    filter.frequency.value = 4600;
    fire.connect(filter).connect(this.master);
    fire.start();
    this.fire = fire;
  }

  playFireworkSound(phase, pan, duration) {
    const now = this._ensureUnlocked();
    if (now === null) return;
    const ac = this.ctx;
    const pitch = .88 + Math.random() * .24;

    // Шум проходит через движущийся фильтр. Случайное смещение не даёт залпам звучать одинаково.
    const noise = (start, seconds, type, from, to, q, stereo = pan, echo = .55) => {
      const source = ac.createBufferSource();
      source.buffer = this.noiseBuf;
      source.loop = true;
      source.playbackRate.value = .9 + Math.random() * .2;
      const filter = ac.createBiquadFilter();
      filter.type = type;
      filter.Q.value = q;
      filter.frequency.setValueAtTime(from * pitch, start);
      filter.frequency.exponentialRampToValueAtTime(to * pitch, start + seconds);
      const gain = ac.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain);
      this._connectWithPan(gain, stereo, 1, echo, true);
      source.start(start, Math.random() * this.noiseBuf.duration);
      source.stop(start + seconds);
      return gain.gain;
    };
    const envelope = (gain, start, seconds, peak, attack = .003) => {
      gain.setValueAtTime(0, start);
      gain.linearRampToValueAtTime(peak, start + attack);
      gain.exponentialRampToValueAtTime(.0001, start + seconds);
    };

    if (phase === 'launch') {
      // Короткий толчок при старте, струя и узкий свист до самой вершины.
      envelope(noise(now, .32, 'lowpass', 1350, 140, 1), now, .32, .76);
      const hiss = noise(now, duration, 'bandpass', 2300, 530, .85);
      hiss.setValueAtTime(0, now);
      hiss.linearRampToValueAtTime(.19, now + .055);
      hiss.exponentialRampToValueAtTime(.012, now + duration * .85);
      hiss.linearRampToValueAtTime(0, now + duration);
      const whistle = noise(now, duration, 'bandpass', 780, 2150, 55);
      whistle.setValueAtTime(0, now);
      whistle.linearRampToValueAtTime(.7, now + duration * .31);
      whistle.exponentialRampToValueAtTime(.18, now + duration * .83);
      whistle.linearRampToValueAtTime(0, now + duration);
      return;
    }

    // После вспышки слышны резкий фронт, низкий удар и более далёкое отражение.
    const boom = now + .055;
    envelope(noise(boom, .23, 'lowpass', 5800, 420, .7), boom, .23, .58);
    envelope(noise(boom, 1.45, 'lowpass', 350, 65, 5), boom, 1.45, 1.5, .014);
    envelope(noise(boom + .19, 1.35, 'lowpass', 580, 105, 2, -pan, .9), boom + .19, 1.35, .52, .036);

    // Два независимых облака потрескивания по краям взрыва.
    for (const side of [-1, 1]) {
      const crackle = noise(boom, duration, 'bandpass', 4600, 1500, 1.1, pan + side * .32, .35);
      for (let t = .16; t < duration - .06; t += .038 + Math.random() * .09) {
        const peak = (.07 + Math.random() * .24) * (1 - t / duration);
        envelope(crackle, boom + t, .016 + Math.random() * .02, peak, .001);
      }
    }
  }

  // У каждого эффекта свой выход. Фоновая мелодия продолжает идти тише,
  // пока не отзвучат все эффекты, даже если их запустили одновременно.
  _magicVoice(name, now) {
    const ac = this.ctx;
    this._stopVoice(name);
    const bus = ac.createGain();
    bus.connect(this.master);
    const echo = ac.createGain();
    echo.gain.value = .72;
    bus.connect(echo).connect(this.effectReverb);
    const sources = new Set();
    this.magic.set(name, { bus, sources });
    this._mixMusic();
    const play = (source, time, length, offset) => {
      sources.add(source);
      source.onended = () => {
        sources.delete(source);
        if (sources.size) return;
        bus.disconnect();
        if (this.magic.get(name)?.bus === bus) {
          this.magic.delete(name);
          this._mixMusic();
        }
      };
      if (offset === undefined) source.start(time);
      else source.start(time, offset);
      source.stop(time + length);
    };

    // Стеклянная атака с короткими обертонами и мягкая подложка из двух голосов.
    function tone(delay, midi, volume, length, stereo, pad = false) {
      const t = now + delay;
      const pan = ac.createStereoPanner?.();
      if (pan) {
        pan.pan.value = stereo;
        pan.connect(bus);
      }
      const partials = pad ? [[1, .64, 1], [1.003, .46, 1]] : [[1, 1, 1], [2.005, .29, .58], [3.99, .13, .32]];
      for (const [ratio, level, decay] of partials) {
        const osc = ac.createOscillator();
        osc.frequency.value = midiToFreq(midi) * ratio;
        const env = ac.createGain();
        const seconds = length * decay;
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(volume * level, t + (pad ? .38 : .009));
        if (pad) env.gain.linearRampToValueAtTime(.0001, t + seconds);
        else env.gain.exponentialRampToValueAtTime(.0001, t + seconds);
        osc.connect(env).connect(pan || bus);
        play(osc, t, seconds);
      }
    }
    return { bus, play, tone };
  }

  _mixMusic() {
    // Вступление продолжается под последним аккордом зажигания.
    const active = this.magic.size > 0;
    const ignitionOnly = this.magic.size === 1 && this.magic.has('ignition');
    const level = ignitionOnly ? .65 : (active ? .27 : 1);
    for (const node of [this.dry, this.reverbSend]) {
      node.gain.setTargetAtTime(level, this.ctx.currentTime, active ? .08 : .36);
    }
  }

  _stopVoice(name) {
    const voice = this.magic.get(name);
    if (!voice) return;
    const now = this.ctx.currentTime;
    voice.bus.gain.setTargetAtTime(0, now, .016);
    for (const source of voice.sources) source.stop(now + .08);
    this.magic.delete(name);
  }

  stopEffects() {
    for (const name of this.magic.keys()) this._stopVoice(name);
    if (this.ctx) this._mixMusic();
  }

  playSnowGlobeSound(duration) {
    const now = this._ensureUnlocked();
    if (now === null) return;
    const ac = this.ctx;
    const { bus, play, tone } = this._magicVoice('snow', now);
    const wind = ac.createGain();
    wind.gain.value = .68;
    wind.connect(bus);
    // У длинного шума нет заметного повтора короткого буфера ударов.
    const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * duration), ac.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    // Низкий гул, свист на двух расстояниях и шорох пролетающего снега.
    const layer = (type, hz, q, volume, side) => {
      const source = ac.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = type;
      filter.Q.value = q;
      const gain = ac.createGain();
      const pan = ac.createStereoPanner?.();
      source.connect(filter).connect(gain);
      if (pan) gain.connect(pan).connect(wind);
      else gain.connect(wind);
      const count = 161;
      const frequencies = new Float32Array(count);
      const levels = new Float32Array(count);
      const positions = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1);
        const t = u * 8;
        const gust = .7 - .21 * Math.cos(2.4*t + side*.48) + .08 * Math.sin(5*t + side);
        const swell = Math.min(1, u * 6, (1 - u) * 3);
        levels[i] = volume * gust * swell * (duration < 4 ? .55 : 1);
        frequencies[i] = hz * (.51 + .63*gust + .11*Math.sin(1.7*t + side)) * (.7 + .3*swell);
        positions[i] = .31 * side + .47 * Math.sin(3.6*t + side*.8) * swell;
      }
      gain.gain.setValueCurveAtTime(levels, now, duration);
      filter.frequency.setValueCurveAtTime(frequencies, now, duration);
      pan?.pan.setValueCurveAtTime(positions, now, duration);
      play(source, now, duration, Math.random() * duration);
    };
    layer('lowpass', 310, 1, .83, 0);
    layer('bandpass', 475, 15, .94, -.8);
    layer('bandpass', 780, 23, .44, .8);
    layer('bandpass', 2750, 1.25, .12, .5);

    // Четыре фразы музыкальной шкатулки на один оборот ёлки.
    const phrases = [
      [[50,57,64], [78,81,88,85,81]],
      [[47,54,62], [86,78,81,85,90]],
      [[43,50,59], [83,86,81,78,76]],
      [[50,57,66], [76,81,85,90,86]],
    ];
    const beats = [0, .32, .68, 1.26, 1.53];
    const count = duration < 4 ? 1 : phrases.length;
    for (let i = 0; i < count; i++) {
      const [chord, melody] = phrases[i];
      chord.forEach((note, j) => tone(i*1.86 + j*.05, note, .054, 2.28, (j-1)*.35, true));
      melody.forEach((note, j) => {
        const start = i*1.86 + beats[j];
        tone(start, note, j === 0 || j === 2 ? .14 : .092, Math.min(1.68, duration-start), .52*Math.sin(start*1.6));
      });
    }
  }

  playStyleSound(climb) {
    const now = this._ensureUnlocked();
    if (now === null) return;
    const { tone, play, bus } = this._magicVoice('style', now);
    if (!climb) {
      tone(0, 81, .08, 1.2, 0);
      return;
    }

    // Шорох поднимается вместе с искрами, перезвон переходит от края к центру.
    const ac = this.ctx;
    const air = ac.createBufferSource();
    air.buffer = this.noiseBuf;
    air.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.8;
    filter.frequency.setValueAtTime(540, now);
    filter.frequency.exponentialRampToValueAtTime(6200, now + climb);
    const envelope = ac.createGain();
    envelope.gain.setValueCurveAtTime([0, .068, .056, .047, .058, .046, .036, 0], now, climb);
    air.connect(filter).connect(envelope).connect(bus);
    play(air, now, climb);

    const shimmer = [57, 64, 71, 76, 73, 81, 85, 83, 88, 92, 90, 95, 100];
    shimmer.forEach((note, i) => {
      const u = 1 - (1-i/shimmer.length)**1.25;
      const pan = .66 * Math.sin(u*12) * (1-u);
      tone(u*climb, note, .10-.052*u, 1.45-.5*u, pan);
      tone(u*climb+.083, note+12, .022, .65, -pan);
    });
    [69, 76, 85, 93].forEach((note, i) => tone(climb+.028*i, note, .095, 1.95, (i-1.5)*.16));
  }

  playGiftSound(lift) {
    const now = this._ensureUnlocked();
    if (now === null) return;
    const { tone } = this._magicVoice('gift', now);
    if (lift) {
      tone(0, 62, .085, 1.12, -.18);
      tone(.22, 69, .08, .91, .12);
    }
    // Подъём крышки, разлёт искр и затихающий аккорд под карточкой.
    [74, 81, 86, 88, 93, 97].forEach((note, i) =>
      tone(lift + i*.067, note, .125 - i*.012, 1.64, Math.sin(i*2)*.54));
    [62, 69, 78].forEach((note, i) => tone(lift + .31 + i*.055, note, .059, 2.15, (i-1)*.22, true));
    tone(lift + .49, 90, .11, 2.38, 0);
  }

  stopGiftSound() {
    if (!this.magic.has('gift')) return;
    this._stopVoice('gift');
    this._mixMusic();
  }

  playWishLaunchSound(flight) {
    const now = this._ensureUnlocked();
    if (now === null) return;
    const { tone } = this._magicVoice('wish', now);
    if (flight) {
      // Стереопанорама следует за звездой. Мелкие отзвуки остаются позади неё.
      [57,64,71].forEach((note, i) => tone(.12*i, note, .045, flight, -.6 + i*.35, true));
      const notes = [69,76,78,85,83,90,88,81,86,93,88,90,97,95,100];
      notes.forEach((note, i) => {
        const u = (i / notes.length) ** 1.22;
        const pan = 1.04*u - .76;
        tone(u*flight, note, .108 - u*.049, 1.65, pan);
        tone(u*flight + .14, note + 12, .024, .89, pan - .14);
      });
    }
    if (flight) {
      [50, 69, 78].forEach((note, i) => tone(flight + .07*i, note, .05, 3.48, (i-1)*.28, true));
      [93, 86, 90, 98].forEach((note, i) => tone(flight + .8 + .49*i, note, .073 - .01*i, 1.86, .56*Math.cos(i*2)));
    }
    [74,81,90,97].forEach((note, i) => {
      tone(flight + i*.046, note, .105, 2.05 - i*.1, flight ? .36 - .12*i : 0);
    });
  }

  async _loadRecording() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(new URL('../audio/winter-magic.mp3', import.meta.url), {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(String(response.status));
      return await this.ctx.decodeAudioData(await response.arrayBuffer());
    } catch (error) {
      this.recordingBuffer = null;
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  async _playRecording() {
    const output = this.dry;
    const ac = this.ctx;
    const source = ac.createBufferSource();
    try {
      this.recordingBuffer ??= this._loadRecording();
      source.buffer = await this.recordingBuffer;
    } catch {
      if (output !== this.dry) return;
      this.trackId = 'chimes';
      this.loopStartTime = Math.max(this.loopStartTime, ac.currentTime);
      this._scheduleNotes();
      this.onFallback?.();
      return;
    }
    if (output !== this.dry) return;
    this.recording = source;
    source.loop = true;
    const level = ac.createGain();
    // Подводим тихую челесту к уровню колокольчиков, сдерживая пик струнных.
    level.gain.value = 1.05;
    const dynamics = ac.createDynamicsCompressor();
    dynamics.threshold.value = -17;
    dynamics.knee.value = 10;
    dynamics.ratio.value = 2;
    dynamics.attack.value = .025;
    dynamics.release.value = .45;
    source.connect(level).connect(dynamics).connect(output);
    source.start(Math.max(ac.currentTime, this.loopStartTime));

    // Слушаем атаку инструментов до приглушения. Эффекты не попадают в анализатор.
    const analyser = ac.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = .3;
    source.connect(analyser);
    const bins = new Uint8Array(analyser.frequencyBinCount);
    const previous = new Uint8Array(bins.length);
    let last = -1, average = 0;
    this.timer = setInterval(() => {
      analyser.getByteFrequencyData(bins);
      let rise = 0;
      for (let i = 2; i < 110; i++) rise += Math.max(0, bins[i] - previous[i]);
      previous.set(bins);
      if (rise > Math.max(180, average * 1.45) && ac.currentTime - last > .24) {
        last = ac.currentTime;
        this.onBeat(Math.min(.54, .23 + rise / 4800));
      }
      average += (rise - average) * .12;
    }, 35);
  }

  _scheduleNotes() {
    this.timer = setInterval(() => this._tick(), 35);
    this._tick();
  }

  _tick() {
    if (!this.playing || !this.ctx) return;
    const ac = this.ctx;
    const track = TRACK_MAP[this.trackId] || TRACK_MAP.shchedryk;
    const secPerBeat = 60 / track.bpm;
    const horizon = ac.currentTime + 0.16;
    let safety = 0;
    while (safety++ < 96) {
      const ev = track.events[this.nextIdx];
      const evTime = this.loopStartTime + (this.nextLoop * track.lengthBeats + ev[0]) * secPerBeat;
      if (evTime > horizon) break;
      if (evTime >= ac.currentTime - 0.04) {
        this.triggerNote(Math.max(ac.currentTime + 0.006, evTime), ev[2], ev[1] * secPerBeat, ev[3], ev[4]);
      }
      this.nextIdx++;
      if (this.nextIdx >= track.events.length) { this.nextIdx = 0; this.nextLoop++; }
    }
  }

  start({ delaySec = 0.05 } = {}) {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.playing) this._fadeMusic();
    const now = this.ctx.currentTime;
    this.playing = true;
    this.loopStartTime = now + delaySec;
    this.nextLoop = 0;
    this.nextIdx = 0;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
    this.master.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume), now + 0.22);
    if (this.trackId === 'magic') this._playRecording();
    else this._scheduleNotes();
  }

  stop() {
    this.fireplace(false);
    this.stopEffects();
    this.playing = false;
    this._fadeMusic();
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
      this.master.gain.linearRampToValueAtTime(0.0001, now + 0.14);
    }
  }

  setTrack(trackId, restartIfPlaying = true) {
    if (trackId === this.trackId || (trackId !== 'magic' && !Object.hasOwn(TRACK_MAP, trackId))) return;
    this.trackId = trackId;
    if (this.playing && restartIfPlaying) this.start();
  }

  setSoundMode(mode) {
    this.soundMode = mode;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx && this.master && this.playing) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(Math.max(0.0001, this.volume), now, 0.03);
    }
  }
}
