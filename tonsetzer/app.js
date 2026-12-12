// Tonsetzer · the page. Every demonstration here behaves as the app does, in miniature: the score
// breaking into systems, the pencil and its ghost, REC with a bar of count-in, TON's keys,
// stages, pads and drummers, seven KLANG cards, Sätze linked, a mixer. Sound is made in the browser (Web Audio),
// only after a click, and never by itself.
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

/* ───────────── sound ───────────── */
let ac = null, out = null, soundOn = false, userMuted = false;
const soundBtn = $('#sound');
function ctx() {
  if (!soundOn) return null;
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    out = ac.createGain(); out.gain.value = 0.55;
    out.connect(comp); comp.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function setSound(on) {
  soundOn = on;
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.querySelector('.sound-word').textContent = on ? 'Sound on' : 'Sound off';
  if (on) ctx(); else if (ac) ac.suspend();
}
soundBtn.addEventListener('click', () => { userMuted = soundOn; setSound(!soundOn); });
/** A demonstration was touched: sound comes on, unless it was turned off by hand. */
function want() { if (!soundOn && !userMuted) setSound(true); return ctx(); }

function panner(a, pan, dest) {
  if (a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(dest); return p; }
  return dest;
}
function env(g, t, peak, attack, decay) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}
/** The default instrument: a glockenspiel, its bar's partials (1 : 2.76 : 5.40 : 8.93). */
function glock(m, vel = 0.8, when = 0, dest) {
  const a = ctx(); if (!a) return;
  const t = Math.max(a.currentTime, when), f = mtof(m + 12);
  [[1, 1, 1.4], [2.756, 0.3, 0.45], [5.404, 0.12, 0.22], [8.933, 0.05, 0.12]].forEach(([r, amp, dec]) => {
    if (f * r > 18000) return;
    const o = a.createOscillator(), g = a.createGain();
    o.frequency.value = f * r; o.connect(g); g.connect(dest || out);
    env(g, t, 0.22 * vel * amp, 0.002, dec * (1.2 - vel * 0.3));
    o.start(t); o.stop(t + dec + 0.1);
  });
}
function click(accent, when = 0) {
  const a = ctx(); if (!a) return;
  const t = Math.max(a.currentTime, when), o = a.createOscillator(), g = a.createGain();
  o.frequency.value = accent ? 1760 : 1180; o.connect(g); g.connect(out);
  env(g, t, accent ? 0.25 : 0.15, 0.001, 0.05); o.start(t); o.stop(t + 0.08);
}
/** TON's voice: a soft electric piano, held while the key is. */
function keyVoice(m, vel) {
  const a = ctx(); if (!a) return null;
  const t = a.currentTime, f = mtof(m);
  const car = a.createOscillator(), mod = a.createOscillator(), mg = a.createGain(), g = a.createGain(), lp = a.createBiquadFilter();
  mod.frequency.value = f; mg.gain.setValueAtTime(f * 2.2 * vel, t); mg.gain.exponentialRampToValueAtTime(f * 0.15, t + 1.2);
  mod.connect(mg); mg.connect(car.frequency); car.frequency.value = f;
  lp.type = 'lowpass'; lp.frequency.value = 2400 + vel * 3000;
  car.connect(lp); lp.connect(g); g.connect(out);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * vel + 0.02, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.05 * vel + 0.01, t + 1.6);
  car.start(t); mod.start(t);
  return { off() { const n = a.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.25); car.stop(n + 0.3); mod.stop(n + 0.3); } };
}
function noise(a, dur) {
  const b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(); s.buffer = b; return s;
}
/** Eight drum parts, after Schranz's circuit: a triangle-ish VCO with a falling pitch, noise, a click.
 *  `light` 0..1 (up the stage: shorter, brighter), `pan` −1..1, `damp` shortens. */
function drum(part, { light = 0.5, pan = 0, vel = 1, damp = 0, when = 0, dest } = {}) {
  const a = ctx(); if (!a) return;
  const t = Math.max(a.currentTime, when), d = (1.6 - light) * (1 - damp * 0.6), bus = panner(a, pan, dest || out);
  const tone = (f0, f1, dec, type = 'sine', amp = 0.7) => {
    const o = a.createOscillator(), g = a.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dec * 0.6);
    o.connect(g); g.connect(bus); env(g, t, amp * vel, 0.001, dec); o.start(t); o.stop(t + dec + 0.05);
  };
  const hiss = (ftype, f, q, dec, amp, at = 0) => {
    const n = noise(a, dec + 0.05), fl = a.createBiquadFilter(), g = a.createGain();
    fl.type = ftype; fl.frequency.value = f; fl.Q.value = q;
    n.connect(fl); fl.connect(g); g.connect(bus); env(g, t + at, amp * vel, 0.001, dec); n.start(t + at); n.stop(t + at + dec + 0.05);
  };
  const lift = 0.7 + light * 0.8;
  switch (part) {
    case 'KICK': tone(160 * lift, 44, 0.45 * d, 'sine', 0.9); hiss('lowpass', 3000, 0.7, 0.01, 0.3); break;
    case 'SNARE': tone(190 * lift, 150, 0.12 * d, 'triangle', 0.4); hiss('bandpass', 2600 * lift, 0.8, 0.22 * d, 0.5); break;
    case 'RIM': tone(1700 * lift, 1500, 0.03, 'square', 0.18); hiss('highpass', 4000, 0.7, 0.02, 0.2); break;
    case 'CLAP': [0, 0.012, 0.024].forEach(at => hiss('bandpass', 1300 * lift, 1.2, 0.03, 0.45, at)); hiss('bandpass', 1300 * lift, 1.2, 0.2 * d, 0.3, 0.03); break;
    case 'HAT': hiss('highpass', 7500 * lift, 0.8, 0.06 * d, 0.32); break;
    case 'METAL': [540, 800, 1170, 1530].forEach(f => tone(f * lift, f * lift * 0.99, 0.6 * d, 'square', 0.05)); hiss('highpass', 6000, 0.6, 0.5 * d, 0.12); break;
    case 'TOM': tone(220 * lift, 120 * lift, 0.35 * d, 'sine', 0.7); break;
    default: tone(560 * lift, 540 * lift, 0.18 * d, 'square', 0.12); tone(845 * lift, 830 * lift, 0.18 * d, 'square', 0.1);
  }
}

/* ───────────── engraving ─────────────
   A staff space S; the noteheads and clefs in Bravura at four spaces to the em (SMuFL). */
const S = 10;
const STEP = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };
const diat = m => Math.floor(m / 12) * 7 + (STEP[((m % 12) + 12) % 12] ?? STEP[(m % 12) - 1]);
const E4 = diat(64);
const yOf = (m, top) => top + 4 * S - (diat(m) - E4) * S / 2;
const MIDI_OF = [0, 2, 4, 5, 7, 9, 11];
const fromDiat = d => Math.floor(d / 7) * 12 + MIDI_OF[((d % 7) + 7) % 7];
function glyph(parent, ch, x, y, size = 4 * S, cls = 'glyph') {
  const t = svg('text', { x, y, 'font-size': size, class: cls }, parent); t.textContent = ch; return t;
}
function staffLines(g, x0, x1, top) {
  for (let i = 0; i < 5; i++) svg('line', { x1: x0, x2: x1, y1: top + i * S, y2: top + i * S }, g);
}
function ledgers(g, x, m, top) {
  const d = diat(m), w = 16;
  for (let k = E4 - 2; k >= d; k -= 2) { const y = top + 4 * S + (E4 - k) * S / 2; svg('line', { x1: x - 3, x2: x + w, y1: y, y2: y, class: 'ledger' }, g); }
  for (let k = E4 + 10; k <= d; k += 2) { const y = top - (k - E4 - 8) * S / 2; svg('line', { x1: x - 3, x2: x + w, y1: y, y2: y, class: 'ledger' }, g); }
}
const HEAD = { 4: '', 2: '', 1: '', 0.5: '', 3: '', 1.5: '' };
/** One note, its stem and (unbeamed) flag; gives the stem's end for beams. */
function note(g, x, m, dur, top, { up = null, flag = true, cls = 'glyph' } = {}) {
  const y = yOf(m, top);
  ledgers(g, x, m, top);
  glyph(g, HEAD[dur] || '', x, y, 4 * S, cls);
  if (dur === 3 || dur === 1.5) glyph(g, '', x + 16, (diat(m) - E4) % 2 === 0 ? y - S / 2 : y, 4 * S, cls);
  if (dur >= 4) return null;
  const isUp = up ?? diat(m) < E4 + 4;
  const sx = isUp ? x + 11.4 : x + 0.6, sy = isUp ? y - 3.4 * S : y + 3.4 * S;
  svg('line', { x1: sx, x2: sx, y1: y + (isUp ? -1 : 1), y2: sy, class: 'stem' }, g);
  if (dur === 0.5 && flag) glyph(g, isUp ? '' : '', sx - 0.6, sy, 4 * S, cls);
  return { sx, sy, up: isUp };
}
function rest(g, x, dur, top) {
  const ch = { 4: '', 2: '', 1: '', 0.5: '' }[dur];
  glyph(g, ch, x, dur === 4 ? top + S : top + 2 * S);
}

/* ───────────── A · systems ───────────── */
// J. S. Bach, Cello Suite No. 1 in G major, BWV 1007, Prelude, bars 1–4: [beat, beats, midi]
const PRELUDE = [[43, 50, 59, 57, 59, 50, 59, 50], [43, 52, 60, 59, 60, 52, 60, 52], [43, 54, 60, 59, 60, 54, 60, 54], [43, 55, 59, 57, 59, 55, 59, 54]];
const TUNE = PRELUDE.flatMap((fig, bar) => [0, 2].flatMap(h => fig.map((m, i) => [bar * 4 + h + i * 0.25, 0.25, m])));
const BARS = 4;
// the bass clef: a pitch drawn where the treble clef would draw the note twelve steps higher
const bassDisp = m => fromDiat(diat(m) + 12);
const sysBox = $('#systems');
let sysGeom = null;
function drawSystems() {
  const per = +$('#bpl').value; $('#bpl-out').textContent = per;
  const W = 1000, left = 82, lineH = 118, top0 = 34, lines = Math.ceil(BARS / per);
  const s = svg('svg', { viewBox: `0 0 ${W} ${lines * lineH + 14}` });
  const bw = (W - left - 4) / per;
  sysGeom = { per, left, bw, lineH, top0, lines };
  for (let L = 0; L < lines; L++) {
    const top = top0 + L * lineH, g = svg('g', {}, s), st = svg('g', { class: 'staff' }, g);
    const nbars = Math.min(per, BARS - L * per), x1 = left + nbars * bw;
    staffLines(st, 0, x1, top);
    glyph(g, '\uE062', 4, top + S);            // F clef
    glyph(g, '\uE262', 40, top + S);           // F sharp: G major
    if (L === 0) { glyph(g, '\uE084', 56, top + S); glyph(g, '\uE084', 56, top + 3 * S); }
    svg('text', { x: 0, y: top - 14, class: 'sysnum' }, g).textContent = L * per + 1;
    for (let b = 0; b <= nbars; b++) svg('line', { x1: left + b * bw, x2: left + b * bw, y1: top, y2: top + 4 * S, class: 'barline' }, g);
    for (let b = 0; b < nbars; b++) {
      const bar = L * per + b, bx = left + b * bw;
      const xs = beat => bx + 14 + (beat / 4) * (bw - 24);
      // each beat's four sixteenths under two beams
      for (let beat = 0; beat < 4; beat++) {
        const grp = TUNE.filter(n => n[0] >= bar * 4 + beat && n[0] < bar * 4 + beat + 1);
        if (!grp.length) continue;
        const up = grp.reduce((t, n) => t + diat(bassDisp(n[2])), 0) / grp.length < E4 + 4;
        const ends = grp.map(n => note(g, xs(n[0] - bar * 4), bassDisp(n[2]), 0.25, top, { up, flag: false }));
        const ey = up ? Math.min(...ends.map(e => e.sy)) : Math.max(...ends.map(e => e.sy));
        $$('line.stem', g).slice(-grp.length).forEach(l => l.setAttribute('y2', ey));
        const a = ends[0].sx, c = ends[ends.length - 1].sx, d = up ? 5 : -5, k = up ? 8 : -8;
        for (const off of [0, k]) svg('polygon', { class: 'beam', points: `${a},${ey + off} ${c},${ey + off} ${c},${ey + off + d} ${a},${ey + off + d}` }, g);
      }
    }
  }
  s.appendChild(svg('line', { class: 'playhead', x1: -10, x2: -10, y1: 0, y2: 0, id: 'ph-a' }));
  sysBox.replaceChildren(s);
}
if (matchMedia('(max-width: 700px)').matches) $('#bpl').value = 1;
$('#bpl').addEventListener('input', drawSystems);
drawSystems();
function placeHeadA(beat) {
  const ph = $('#ph-a'); if (!ph || !sysGeom) return;
  if (beat == null) { ph.setAttribute('x1', -10); ph.setAttribute('x2', -10); return; }
  const { per, left, bw, lineH, top0 } = sysGeom, bar = Math.floor(beat / 4), L = Math.floor(bar / per);
  const x = left + (bar % per) * bw + 14 + ((beat % 4) / 4) * (bw - 24), top = top0 + L * lineH;
  ph.setAttribute('x1', x); ph.setAttribute('x2', x); ph.setAttribute('y1', top - 8); ph.setAttribute('y2', top + 4 * S + 8);
}

/* ───────────── one transport for the page ─────────────
   One thing plays at a time; each demo gives its length, tempo and what to do on each step. */
let playing = null;
function stopAll() {
  if (!playing) return;
  clearInterval(playing.timer); playing.btn?.classList.remove('playing'); playing.btn?.setAttribute('aria-label', 'Play');
  if (playing.btn) playing.btn.textContent = '▶';
  playing.onStop?.(); playing = null;
}
/** Plays `beats` beats at `bpm`, looping; `onBeat(b, when)` schedules each eighth, `onFrame(b)` draws. */
function play(btn, { beats, bpm, onEighth, onFrame, onStop, loop = true, startAt = 0 }) {
  stopAll();
  const a = want(); if (!a) return;
  const spb = 60 / bpm, t0 = a.currentTime + 0.08 - startAt * spb;
  let next = startAt;
  const p = { btn, onStop, t0, spb, beats };
  playing = p;
  if (btn) { btn.classList.add('playing'); btn.textContent = '■'; btn.setAttribute('aria-label', 'Stop'); }
  p.timer = setInterval(() => {
    const now = a.currentTime, beat = (now - t0) / spb;
    while (next * spb + t0 < now + 0.15) {
      if (next >= beats) { if (!loop) break; }
      onEighth?.(next % beats, t0 + next * spb);
      next += 0.5;
    }
    if (!loop && beat >= beats) { stopAll(); return; }
    onFrame?.(((beat % beats) + beats) % beats, beat);
  }, 25);
  return p;
}
function toggle(btn, opts) { if (playing && playing.btn === btn) stopAll(); else play(btn, opts); }
$('[data-play="systems"]').addEventListener('click', e => toggle(e.currentTarget, {
  beats: BARS * 4, bpm: 66,
  onEighth: (b, when) => TUNE.filter(n => n[0] >= b && n[0] < b + 0.5).forEach(n => glock(n[2] + 12, 0.7, when + (n[0] - b) * 60 / 66)),
  onFrame: b => placeHeadA(b), onStop: () => placeHeadA(null),
}));

/* ───────────── B · write or play ───────────── */
const writer = $('#writer');
let wNotes = [[0, 1, 72], [1, 1, 76], [2, 1, 79], [4, 2, 77], [6, 1, 76]];
let wValue = 1, ghost = null, recording = false, countIn = 0;
const WB = { W: matchMedia('(max-width: 700px)').matches ? 560 : 1000, left: 70, top: 32, beats: 8 };
const wx = t => WB.left + 14 + (t / WB.beats) * (WB.W - WB.left - 34);
function wDraw(fresh) {
  const s = svg('svg', { viewBox: `0 0 ${WB.W} 112` }), top = WB.top;
  staffLines(svg('g', { class: 'staff' }, s), 0, WB.W - 6, top);
  glyph(s, '', 4, top + 3 * S); glyph(s, '', 38, top + S); glyph(s, '', 38, top + 3 * S);
  [WB.left, (WB.left + WB.W - 6) / 2 + 26, WB.W - 6].forEach((x, i) => svg('line', { x1: i === 1 ? wx(4) - 10 : x, x2: i === 1 ? wx(4) - 10 : x, y1: top, y2: top + 4 * S, class: 'barline' }, s));
  for (const n of wNotes) {
    const g = svg('g', { class: fresh && n === fresh ? 'note-new' : '' }, s);
    note(g, wx(n[0]), n[2], n[1], top);
  }
  if (ghost && wValue) note(svg('g', { class: 'ghost' }, s), wx(ghost[0]), ghost[2], wValue, top);
  svg('line', { class: 'playhead', id: 'ph-b', x1: -10, x2: -10, y1: top - 10, y2: top + 4 * S + 10 }, s);
  if (countIn) { const t = svg('text', { x: WB.W - 8, y: 14, 'text-anchor': 'end', class: 'countin' }, s); t.textContent = `COUNT-IN ${countIn}`; }
  writer.replaceChildren(s);
}
function wPoint(e) {
  const r = writer.querySelector('svg').getBoundingClientRect(), k = WB.W / r.width;
  const x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
  const t = clamp(Math.floor(((x - WB.left - 14) / (WB.W - WB.left - 34)) * WB.beats / 0.5) * 0.5, 0, WB.beats - 0.5);
  const d = clamp(Math.round(E4 + (WB.top + 4 * S - y) / (S / 2)), diat(60), diat(84));
  return [t, x, fromDiat(d)];
}
function place(t, d, m) {
  if (t + d > WB.beats) t = WB.beats - d;
  if (t < 4 && t + d > 4 && d <= 4) t = d > 4 - t ? Math.max(0, 4 - d) : t; // a note keeps to its bar
  wNotes = wNotes.filter(n => n[0] + n[1] <= t || n[0] >= t + d);
  const n = [t, d, m]; wNotes.push(n); wNotes.sort((a, b) => a[0] - b[0]);
  return n;
}
function erase(t) { const before = wNotes.length; wNotes = wNotes.filter(n => !(t >= n[0] - 0.25 && t < n[0] + Math.max(n[1], 0.5))); return before !== wNotes.length; }
let rubbing = false;
writer.addEventListener('pointermove', e => {
  const [t, , m] = wPoint(e);
  if (wValue === 0) { if (rubbing && erase(t)) wDraw(); return; }
  ghost = [t, wValue, m]; wDraw();
});
writer.addEventListener('pointerleave', () => { ghost = null; rubbing = false; wDraw(); });
writer.addEventListener('pointerdown', e => {
  const [t, , m] = wPoint(e);
  if (wValue === 0) { rubbing = true; writer.setPointerCapture(e.pointerId); if (erase(t)) wDraw(); return; }
  want(); const n = place(t, wValue, m); glock(m, 0.8); wDraw(n);
});
writer.addEventListener('pointerup', () => { rubbing = false; });
$$('.val').forEach(b => b.addEventListener('click', () => {
  $$('.val').forEach(x => x.setAttribute('aria-checked', String(x === b)));
  wValue = +b.dataset.v; writer.classList.toggle('erasing', wValue === 0); wDraw();
}));
$('#clear').addEventListener('click', () => { wNotes = []; wDraw(); });

// the mini keys (C4 to C5), played by the pointer or by A S D F G H J K
const MINI = [60, 62, 64, 65, 67, 69, 71, 72], MINI_KEYS = 'asdfghjk';
const mk = $('#minikeys');
MINI.forEach((m, i) => {
  const b = document.createElement('button'); b.type = 'button';
  b.innerHTML = `<span>${'CDEFGABC'[i]}</span><kbd>${MINI_KEYS[i].toUpperCase()}</kbd>`;
  b.setAttribute('aria-label', 'CDEFGABC'[i]);
  b.addEventListener('pointerdown', e => { e.preventDefault(); miniDown(i); });
  b.addEventListener('pointerup', () => miniUp(i)); b.addEventListener('pointerleave', () => miniUp(i));
  mk.appendChild(b);
});
const held = {};
function playheadBeat() { return playing && playing.btn === $('[data-play="write"]') && ac ? ((ac.currentTime - playing.t0) / playing.spb) : null; }
function miniDown(i) {
  if (held[i]) return; want();
  const m = MINI[i]; glock(m, 0.85); mk.children[i].classList.add('down');
  const b = playheadBeat();
  held[i] = { at: b };
  if (recording && b != null && b >= 0) {
    const t = (Math.round((b % WB.beats) / 0.5) * 0.5) % WB.beats;
    held[i].note = place(t, 0.5, m); wDraw(held[i].note);
  }
}
function miniUp(i) {
  const h = held[i]; if (!h) return; delete held[i]; mk.children[i].classList.remove('down');
  const b = playheadBeat();
  if (h.note && b != null) { const len = clamp(Math.round((b - h.at) / 0.5) * 0.5, 0.5, 2); const [t, , m] = h.note; wNotes = wNotes.filter(n => n !== h.note); place(t, [0.5, 1, 2].reduce((p, c) => Math.abs(c - len) < Math.abs(p - len) ? c : p), m); wDraw(); }
}
function runWrite(btn, withCount) {
  const fig = writer.closest('figure');
  const count = withCount ? 4 : 0;
  play(btn, {
    beats: WB.beats, bpm: 96, startAt: -count,
    onEighth: (b, when) => {
      if (playing && when < playing.t0) { if (b % 1 === 0) click(b === 0, when); return; }
      wNotes.filter(n => n[0] === b).forEach(n => glock(n[2], 0.8, when));
      if (recording && b % 1 === 0) click(b === 0, when);
    },
    onFrame: (_, raw) => {
      const ci = raw < 0 ? Math.ceil(-raw) : 0;
      if (ci !== countIn) { countIn = ci; wDraw(); }
      const ph = $('#ph-b'); if (!ph) return;
      const x = raw < 0 ? -10 : wx(((raw % WB.beats) + WB.beats) % WB.beats);
      ph.setAttribute('x1', x); ph.setAttribute('x2', x);
    },
    onStop: () => { recording = false; countIn = 0; $('#rec').setAttribute('aria-pressed', 'false'); fig.classList.remove('rec-on'); wDraw(); },
  });
}
$('[data-play="write"]').addEventListener('click', e => { if (playing && playing.btn === e.currentTarget) stopAll(); else runWrite(e.currentTarget, recording); });
$('#rec').addEventListener('click', e => {
  const btn = $('[data-play="write"]'), fig = writer.closest('figure');
  if (recording) { recording = false; e.currentTarget.setAttribute('aria-pressed', 'false'); fig.classList.remove('rec-on'); return; }
  recording = true; e.currentTarget.setAttribute('aria-pressed', 'true'); fig.classList.add('rec-on');
  if (!(playing && playing.btn === btn)) runWrite(btn, true);
});
wDraw();


/* ───────────── C · TON ───────────── */
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const QUAL = [ // intervals → suffix, in order of preference
  [[0, 4, 7], ''], [[0, 3, 7], 'm'], [[0, 4, 7, 10], '7'], [[0, 4, 7, 11], 'maj7'], [[0, 3, 7, 10], 'm7'],
  [[0, 3, 6, 10], 'ø'], [[0, 3, 6, 9], '°7'], [[0, 3, 6], '°'], [[0, 4, 8], '+'], [[0, 5, 7], 'sus4'], [[0, 2, 7], 'sus2'],
  [[0, 4, 7, 9], '6'], [[0, 3, 7, 9], 'm6'], [[0, 2, 4, 7], 'add9'], [[0, 2, 4, 7, 10], '9'], [[0, 2, 4, 7, 11], 'maj9'],
  [[0, 2, 3, 7, 10], 'm9'], [[0, 5, 7, 10], '7sus4'], [[0, 4, 10], '7'], [[0, 3, 10], 'm7'], [[0, 4, 11], 'maj7'],
  [[0, 2, 4, 7, 9], '6/9'], [[0, 2, 4, 9, 10], '13'], [[0, 2, 5, 7, 10], '11'],
];
function nameChord(midis) {
  if (midis.length < 2) return null;
  const bass = Math.min(...midis) % 12, pcs = [...new Set(midis.map(m => m % 12))];
  if (pcs.length < 2) return null;
  let best = null;
  for (const r of pcs) {
    const iv = pcs.map(p => (p - r + 12) % 12).sort((a, b) => a - b);
    QUAL.forEach(([q, suf], k) => {
      const all = q.every(x => iv.includes(x)), extra = iv.filter(x => !q.includes(x)).length;
      if (!all || extra) return;
      const score = k + (r === bass ? 0 : 6);
      if (!best || score < best.score) best = { score, name: NAMES[r] + suf + (r === bass ? '' : '/' + NAMES[bass]) };
    });
  }
  return best ? best.name : null;
}
const SUFFIX = { '': [0, 4, 7], 'maj': [0, 4, 7], 'm': [0, 3, 7], 'min': [0, 3, 7], '-': [0, 3, 7], 'dim': [0, 3, 6], '°': [0, 3, 6], 'aug': [0, 4, 8], '+': [0, 4, 8],
  'sus': [0, 5, 7], 'sus4': [0, 5, 7], 'sus2': [0, 2, 7], '7': [0, 4, 7, 10], 'maj7': [0, 4, 7, 11], 'M7': [0, 4, 7, 11], 'Δ': [0, 4, 7, 11], 'Δ7': [0, 4, 7, 11],
  'm7': [0, 3, 7, 10], '-7': [0, 3, 7, 10], 'min7': [0, 3, 7, 10], 'ø': [0, 3, 6, 10], 'ø7': [0, 3, 6, 10], 'm7b5': [0, 3, 6, 10], 'dim7': [0, 3, 6, 9], '°7': [0, 3, 6, 9],
  '6': [0, 4, 7, 9], 'm6': [0, 3, 7, 9], '9': [0, 4, 7, 10, 14], 'maj9': [0, 4, 7, 11, 14], 'm9': [0, 3, 7, 10, 14], 'add9': [0, 4, 7, 14], '7sus': [0, 5, 7, 10], '7sus4': [0, 5, 7, 10],
  '11': [0, 7, 10, 14, 17], '13': [0, 4, 10, 14, 21], '6/9': [0, 4, 9, 14] };
function parseChord(text) {
  const t = text.trim().replace('♯', '#').replace('♭', 'b');
  const mm = /^([A-Ga-g])([#b]?)(.*?)(?:\/([A-Ga-g])([#b]?))?$/.exec(t);
  if (!mm) return null;
  const pc = (l, acc) => ({ c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[l.toLowerCase()] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0) + 12) % 12;
  const iv = SUFFIX[mm[3]]; if (!iv) return null;
  const root = pc(mm[1], mm[2]), bass = mm[4] ? pc(mm[4], mm[5]) : null;
  const low = 60 + (bass ?? root);
  const notes = iv.map(x => { let m = 60 + root + x; while (m <= low && !(bass == null && x === 0)) m += 12; while (m > low + 23) m -= 12; return m; });
  if (bass != null) notes.unshift(low);
  return [...new Set(notes)].sort((a, b) => a - b);
}
const SCALES = [
  ['C MAJOR', 0, [0, 2, 4, 5, 7, 9, 11]], ['D DORIAN', 2, [0, 2, 3, 5, 7, 9, 10]],
  ['A MINOR PENT.', 9, [0, 3, 5, 7, 10]], ['C BLUES', 0, [0, 3, 5, 6, 7, 10]],
];
// the styles: a chord of the key on the degree, as scale steps above it (C major)
const STYLES = [
  ['TONAL', () => [0, 2, 4]], ['POP', d => (d === 0 || d === 3 ? [0, 2, 4, 8] : [0, 2, 4, 7])], ['NUSOUL', () => [0, 2, 4, 6, 8]],
  ['BELLEPOQUE', () => [0, 4, 5, 8, 9]], ['BOSSA', () => [0, 2, 6, 8]], ['BEBOP', () => [0, 2, 6, 8, 12]],
  ['DUKE', () => [0, 2, 4, 5]], ['WONDER', () => [0, 3, 4, 6, 10]], ['ELTON', () => [-7, 0, 2, 4]], ['HOUSE', () => [2, 4, 6, 8]],
];
const SWINGS = [0.5, 0.54, 0.58, 0.62, 0.66, 0.71, 0.75];
const ton = { mode: 0, scale: 0, style: 0, arp: false, swing: 0, latch: false, pads: false };
const LO = 60, narrow = matchMedia('(max-width: 640px)');
const tonDemo = $('#ton-demo'), tonBox = $('#ton');
let keyEls = {};
function buildTon() {
  const oct = narrow.matches ? 1 : 2, hi = LO + oct * 12;
  tonBox.replaceChildren(); keyEls = {};
  const top = document.createElement('div'), bot = document.createElement('div');
  top.className = bot.className = 'row';
  const naturals = []; for (let m = LO; m <= hi; m++) if (![1, 3, 6, 8, 10].includes(m % 12)) naturals.push(m);
  top.style.gridTemplateColumns = bot.style.gridTemplateColumns = `repeat(${naturals.length * 2}, 1fr)`;
  naturals.forEach((m, i) => {
    const k = mkKey(m); k.style.gridColumn = `${i * 2 + 1} / span 2`; bot.appendChild(k);
    const s = m + 1;
    if ([0, 2, 5, 7, 9].includes(m % 12) && s <= hi) { const ks = mkKey(s, true); ks.style.gridColumn = `${i * 2 + 2} / span 2`; top.appendChild(ks); }
  });
  tonBox.append(top, bot); paintTon();
}
function mkKey(m, sharp) {
  const k = document.createElement('div');
  k.className = 'key' + (sharp ? ' sharp' : ''); k.dataset.m = m;
  k.innerHTML = `<i class="fill"></i><span class="nm">${NAMES[m % 12]}${m % 12 === 0 ? Math.floor(m / 12) - 1 : ''}</span>`;
  keyEls[m] = k; return k;
}
narrow.addEventListener?.('change', buildTon);
const sounding = new Map(); // midi → voice
const pressed = new Map();  // pointer or key → input midi
let lastChord = null, liveTimer = 0, arpTimer = null, arpStep = 0, arpNote = null, ghostKeys = [], curVel = 0.7, arpNotes = [];
function stageOut(inputs) {
  let notes = [...inputs];
  if (ton.mode === 1) {
    const [, root, steps] = SCALES[ton.scale];
    const ok = m => steps.includes(((m - root) % 12 + 12) % 12);
    notes = notes.map(m => { let lo = m, hi = m; while (!ok(lo)) lo--; while (!ok(hi)) hi++; return m - lo <= hi - m ? lo : hi; });
  } else if (ton.mode === 2) {
    const C = [0, 2, 4, 5, 7, 9, 11];
    notes = notes.flatMap(m => {
      let d = diat(m); if (!C.includes(m % 12)) d = diat(m - 1);
      const deg = ((d % 7) + 7) % 7;
      return STYLES[ton.style][1](deg).map(st => fromDiat(d + st));
    });
  }
  return [...new Set(notes)].sort((a, b) => a - b);
}
function refreshTon() {
  const inputs = [...new Set(pressed.values())];
  if (ton.arp) {
    // the latch keeps what was played after the keys are let go; new keys replace it
    if (inputs.length || !ton.latch) arpNotes = stageOut(inputs);
    ensureArp(); paintTon(); readChord(arpNotes, inputs.length > 0); return;
  }
  const want_ = stageOut(inputs);
  for (const [m, v] of sounding) if (!want_.includes(m)) { v?.off(); sounding.delete(m); }
  for (const m of want_) if (!sounding.has(m)) sounding.set(m, keyVoice(m, curVel));
  paintTon(); readChord(want_, inputs.length > 0);
}
function readChord(notes, live) {
  const nm = nameChord(notes), box = $('#chordbox'), inp = $('#chord-in');
  if (nm && nm !== lastChord) { lastChord = nm; if (document.activeElement !== inp) inp.value = nm; ghostKeys = []; }
  box.classList.toggle('live', live);
  clearTimeout(liveTimer); if (live) liveTimer = setTimeout(() => box.classList.remove('live'), 600);
}
function paintTon() {
  const [, root, steps] = SCALES[ton.scale];
  for (const m in keyEls) {
    const k = keyEls[m], mm = +m, rel = ((mm - root) % 12 + 12) % 12;
    k.classList.toggle('down', ton.arp ? arpNote === mm : sounding.has(mm));
    k.classList.toggle('ghost', ghostKeys.includes(mm));
    k.classList.toggle('inscale', ton.mode === 1 && steps.includes(rel) && rel !== 0);
    k.classList.toggle('root', ton.mode === 1 && rel === 0);
    k.classList.toggle('out', ton.mode === 1 && !steps.includes(rel));
  }
}
function ensureArp() {
  if (!ton.arp) { clearTimeout(arpTimer); arpTimer = null; arpNote = null; return; }
  if (arpTimer || !arpNotes.length) return;
  const stepDur = 60 / 112 / 2;
  const tick = () => {
    if (!ton.arp || !arpNotes.length) { arpTimer = null; arpNote = null; paintTon(); return; }
    const m = arpNotes[arpStep % arpNotes.length]; arpStep++;
    arpNote = m; const v = keyVoice(m, curVel); setTimeout(() => v?.off(), stepDur * 700); paintTon();
    const sw = SWINGS[ton.swing], d = arpStep % 2 === 1 ? stepDur * 2 * sw : stepDur * 2 * (1 - sw);
    arpTimer = setTimeout(tick, d * 1000);
  };
  tick();
}
tonBox.addEventListener('pointerdown', e => {
  const k = e.target.closest('.key'); if (!k) return; e.preventDefault(); want();
  tonBox.setPointerCapture(e.pointerId);
  const r = k.getBoundingClientRect(); curVel = clamp(1 - (e.clientY - r.top) / r.height, 0.15, 1) * 0.85 + 0.15;
  k.style.setProperty('--vel', Math.round(curVel * 100) + '%');
  pressed.set('p' + e.pointerId, +k.dataset.m); refreshTon();
});
tonBox.addEventListener('pointermove', e => {
  if (!pressed.has('p' + e.pointerId)) return;
  const k = document.elementFromPoint(e.clientX, e.clientY)?.closest('.key'); if (!k) return;
  const m = +k.dataset.m; if (pressed.get('p' + e.pointerId) === m) return;
  pressed.set('p' + e.pointerId, m); refreshTon();
});
const upPtr = e => { if (pressed.delete('p' + e.pointerId)) refreshTon(); };
tonBox.addEventListener('pointerup', upPtr); tonBox.addEventListener('pointercancel', upPtr);
$('#ton-mode').addEventListener('click', e => {
  ton.mode = (ton.mode + 1) % 3; const b = e.currentTarget, o = $('#ton-opt');
  b.textContent = ['OFF', 'SCALE', 'CHORDS'][ton.mode];
  b.className = 'chip piano-only' + ['', ' mode-scale', ' mode-chords'][ton.mode];
  o.disabled = ton.mode === 0; o.textContent = ton.mode === 1 ? SCALES[ton.scale][0] : ton.mode === 2 ? STYLES[ton.style][0] : 'SCALE · STYLE';
  refreshTon();
});
$('#ton-opt').addEventListener('click', e => {
  if (ton.mode === 1) ton.scale = (ton.scale + 1) % SCALES.length; else ton.style = (ton.style + 1) % STYLES.length;
  e.currentTarget.textContent = ton.mode === 1 ? SCALES[ton.scale][0] : STYLES[ton.style][0]; refreshTon();
});
$('#ton-arp').addEventListener('click', e => {
  ton.arp = !ton.arp; e.currentTarget.setAttribute('aria-pressed', String(ton.arp));
  $('#ton-swing').disabled = $('#ton-latch').disabled = !ton.arp;
  for (const [, v] of sounding) v?.off(); sounding.clear(); arpStep = 0; arpNotes = []; refreshTon();
});
$('#ton-swing').addEventListener('click', e => { ton.swing = (ton.swing + 1) % SWINGS.length; e.currentTarget.textContent = `SWING ${Math.round(SWINGS[ton.swing] * 100)}%`; });
$('#ton-latch').addEventListener('click', e => {
  ton.latch = !ton.latch; e.currentTarget.setAttribute('aria-pressed', String(ton.latch));
  if (!ton.latch && !pressed.size) { arpNotes = []; refreshTon(); }
});
$('#chord-in').addEventListener('input', e => { ghostKeys = parseChord(e.target.value) || []; paintTon(); });
buildTon();

/* the drum pads, and the drummers: each pad a part of a style, on a grid of steps ('.' rest,
   'g' ghost, 'o' soft, 'x' played, 'X' accent), as in the app */
const PADS = [['KICK', 36], ['SNARE', 38], ['HAT', 42], ['OPEN HAT', 46], ['HIGH TOM', 50], ['LOW TOM', 45], ['CRASH', 49], ['RIDE', 51]];
const SLOTS = ['GROOVE', 'GROOVE 2', 'GROOVE 3', 'GROOVE 4', 'FILL', 'FILL 2', 'BREAK', 'ENDING'];
// [beats, steps, [[note, line], …]]
const P = (beats, steps, lines) => ({ beats, steps, lines });
const DRUMMERS = [
  ['CHAD', 'Funk rock, after Chad Smith', {
    grooves: [
      P(4, 16, [[42, 'x.x.x.x.x.x.x.x.'], [38, '....X.g.....X.g.'], [36, 'x.....x.x.......']]),
      P(4, 16, [[42, 'XoxoXoxoXoxoXoxo'], [38, '....X..g.g..X...'], [36, 'x..x..x...x.....']]),
      P(4, 16, [[42, 'x.x.x.x.x.x.x...'], [46, '..............x.'], [38, '....X.......X...'], [36, 'x.x...x...x..x..']]),
      P(4, 16, [[53, 'x.x.x.x.x.x.x.x.'], [38, '....X.......X...'], [36, 'x.....x.x.....x.']]),
    ],
    fills: [
      P(4, 16, [[42, 'x.x.x.x.........'], [38, '....xxxx........'], [50, '........xx......'], [47, '..........xx....'], [43, '............xxXX'], [36, 'x.......x.......']]),
      P(4, 16, [[38, 'x.g.X.g.xxxxXXXX'], [36, 'x..x..x.........']]),
    ] }],
  ['TITO', 'Mambo and cha-cha-chá, after Tito Puente', {
    grooves: [
      P(8, 32, [[75, 'x.....x.....x.......x...x.......'], [56, 'X.x.x.x.X.x.x.x.X.x.x.x.X.x.x.x.'], [66, '....x.......x.......x.......x...'], [36, '......x.....x.........x.....x...']]),
      P(4, 16, [[56, 'x...x...x...x...'], [73, 'x.xx..x.x.xx..x.'], [66, '............x.x.'], [36, 'x.......x.......']]),
      P(4, 16, [[60, 'x.xgx.xgx.xgx.xg'], [61, '...o.......o....'], [75, 'x..x...x........'], [36, '......x.....x...']]),
      P(8, 32, [[53, 'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.'], [75, '....x...x.......x.....x.....x...'], [66, '....x.......x.x.....x.......x.x.'], [65, '..........X...............X.....']]),
    ],
    fills: [
      P(4, 16, [[65, 'x.x.xxxx........'], [66, '........x.xxxxXX'], [36, '...............x']]),
      P(4, 16, [[66, 'x.x.x.x.x.x.....'], [65, '............xxxX'], [36, '...............X']]),
    ] }],
  ['ART', 'Hard bop swing, after Art Blakey', {
    grooves: [
      P(4, 12, [[51, 'x..X.xx..X.x'], [44, '...x.....x..'], [36, 'g..g..g..g..'], [38, '........o...']]),
      P(4, 12, [[51, 'x..X.xx..X.x'], [44, '...x.....x..'], [36, 'g..g..g..g..'], [38, '..g....g.ggX']]),
      P(4, 12, [[51, 'x.xX.xx.xX.x'], [38, '...X.....X..'], [36, 'x.....x..o..']]),
      P(4, 12, [[53, 'x.xx.xx.xx.x'], [36, 'x.....x..x..'], [43, '..x..x....x.'], [45, '....o.....o.'], [44, '...x.....x..']]),
    ],
    fills: [
      P(4, 12, [[38, 'xggxgg......'], [50, '......xxx...'], [43, '.........xXX'], [36, 'x........x..']]),
      P(4, 12, [[38, 'gggoooxxxXX.'], [36, '...........X'], [49, '...........X']]),
    ] }],
  ['WILSON', 'Samba and bossa, after Wilson das Neves', {
    grooves: [
      P(4, 16, [[36, 'o..xX..xo..xX..x'], [70, 'oxxXoxxXoxxXoxxX'], [37, 'x.xx.x.xx.x.x.x.']]),
      P(8, 32, [[37, 'x..x..x...x..x....x..x..x...x...'], [36, 'x..xx..xx..xx..xx..xx..xx..xx..x'], [42, 'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.']]),
      P(4, 16, [[37, 'x.x..x.x..x..x..'], [36, 'x..xx..xx..xx..x'], [70, 'oxxXoxxXoxxXoxxX']]),
      P(4, 16, [[67, 'x.x.x...x.x.x...'], [68, '...x...x...x...x'], [36, 'x..xX..xx..xX..x'], [70, 'oxxXoxxXoxxXoxxX']]),
    ],
    fills: [
      P(4, 16, [[38, 'ggooxxXX........'], [50, '........xx......'], [47, '..........xx....'], [43, '............xxXX']]),
      P(4, 16, [[38, 'X..X..X.X.X.XXXX'], [36, 'x..x..x.x.x.....']]),
    ] }],
];
const VEL = { g: 0.3, o: 0.57, x: 0.79, X: 0.98 };
/** A General MIDI drum note, played on the page's drum voices. */
function gm(n, vel, when) {
  const v = { vel, when };
  const m = {
    36: ['KICK', {}], 38: ['SNARE', {}], 37: ['RIM', {}], 42: ['HAT', { damp: 0.3 }], 44: ['HAT', { damp: 0.6, vel: vel * 0.6 }], 46: ['HAT', { light: 0.1 }],
    49: ['METAL', { light: 0.2 }], 51: ['METAL', { light: 0.95, damp: 0.85, vel: vel * 0.45 }], 53: ['METAL', { light: 1, damp: 0.75, vel: vel * 0.55 }],
    50: ['TOM', { light: 0.95 }], 47: ['TOM', { light: 0.7 }], 45: ['TOM', { light: 0.5 }], 43: ['TOM', { light: 0.3 }], 41: ['TOM', { light: 0.12 }],
    56: ['PERC', { light: 0.45 }], 75: ['RIM', { light: 1 }], 65: ['PERC', { light: 0.85 }], 66: ['PERC', { light: 0.55 }],
    60: ['TOM', { light: 1, vel: vel * 0.6 }], 61: ['TOM', { light: 0.85, vel: vel * 0.6 }], 67: ['PERC', { light: 1 }], 68: ['PERC', { light: 0.75 }],
    70: ['HAT', { light: 1, vel: vel * 0.55, damp: 0.5 }], 73: ['HAT', { light: 0.6, vel: vel * 0.5 }],
  }[n];
  if (m) drum(m[0], { ...v, ...m[1] });
}
const padsBox = $('#pads');
const padEls = PADS.map(([name], k) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'pad'; b.dataset.k = k; b.textContent = name;
  padsBox.appendChild(b); return b;
});
// visual order: the bottom row (0–3) under the top one (4–7)
padsBox.append(...padEls.slice(4), ...padEls.slice(0, 4));
const dr = { who: -1, latch: false, groove: null, key: null, fill: null, t0: 0, next: Infinity, timer: null };
const BPM = 100, SPB = 60 / BPM;
const beatAt = t => (t - dr.t0) / SPB, timeOf = b => dr.t0 + b * SPB;
const kit = () => DRUMMERS[dr.who][2];
function patAt(b) {
  if (dr.fill && b >= dr.fill.from - 1e-6) return kit().fills[dr.fill.i];
  return dr.groove != null ? kit().grooves[dr.groove] : null;
}
const grid = (b, pat) => { const sl = pat.beats / pat.steps; return Math.ceil(b / sl - 1e-6) * sl; };
function paintPads() {
  padEls.forEach((p, k) => p.classList.toggle('on', dr.who >= 0 && (dr.groove === k || (dr.fill && dr.fill.slot === k))));
}
function flash(k) { const p = padEls[k]; p.classList.add('hit'); setTimeout(() => p.classList.remove('hit'), 110); }
function drumStop() { dr.groove = dr.key = dr.fill = null; dr.next = Infinity; clearInterval(dr.timer); dr.timer = null; paintPads(); }
function schedule() {
  const a = ctx(); if (!a) return;
  const horizon = a.currentTime + 0.12;
  while (dr.next < Infinity && timeOf(dr.next) < horizon) {
    const b = dr.next, when = timeOf(b);
    let crash = false;
    if (dr.fill && b >= dr.fill.until - 1e-6) {
      crash = dr.fill.after > 0; if (dr.fill.after === 2) dr.groove = null;
      dr.fill = null; setTimeout(paintPads, Math.max(0, (when - a.currentTime) * 1000));
    }
    if (crash) { gm(49, 0.95, when); gm(36, 0.95, when); }
    const pat = patAt(b);
    if (!pat) { dr.next = Infinity; break; }
    const sl = pat.beats / pat.steps, pos = (((b % pat.beats) + pat.beats) % pat.beats) / sl, i = Math.round(pos);
    if (Math.abs(pos - i) < 0.02) for (const [n, line] of pat.lines) { const c = line[i % pat.steps]; if (VEL[c]) gm(n, VEL[c] * (0.6 + 0.4 * dr.vel), when); }
    let nx = grid(b + sl * 0.5, pat);
    if (dr.fill) { if (b < dr.fill.from - 1e-6) nx = Math.min(nx, dr.fill.from); nx = Math.min(nx, dr.fill.until); }
    dr.next = nx;
  }
  if (dr.next === Infinity && !dr.fill && dr.groove == null) { clearInterval(dr.timer); dr.timer = null; paintPads(); }
}
function drumKeyOn(slot, vel) {
  const a = want(); if (!a) return;
  const idle = dr.groove == null && !dr.fill;
  if (idle) dr.t0 = a.currentTime + 0.03;
  const b = Math.max(0, beatAt(a.currentTime));
  dr.vel = vel;
  if (slot < 4) {
    if (dr.latch && dr.groove === slot && !dr.fill) { drumStop(); return; }
    dr.groove = slot; dr.key = slot;
    if (!dr.fill) dr.next = grid(b, kit().grooves[slot]);
  } else {
    const [i, after] = [[0, 0], [1, 0], [0, 1], [1, 2]][slot - 4];
    let until = (Math.floor(b / 4 + 1e-6) + 1) * 4, from = b;
    if (until - b < 1 - 1e-6 && !idle) { from = until; until += 4; }
    dr.fill = { i, from, until, after, slot };
    const g = grid(b, kit().fills[i]);
    dr.next = idle || from <= b ? g : Math.min(dr.next, g);
  }
  if (!dr.timer) dr.timer = setInterval(schedule, 25);
  schedule(); paintPads();
}
function drumKeyOff(slot) {
  if (dr.latch || dr.key !== slot) return;
  dr.groove = dr.key = null;
  if (!dr.fill) drumStop(); else paintPads();
}
const PAD_PLAY = [['KICK', {}], ['SNARE', {}], ['HAT', { damp: 0.3 }], ['HAT', { light: 0.1 }], ['TOM', { light: 0.9 }], ['TOM', { light: 0.45 }], ['METAL', { light: 0.2 }], ['METAL', { light: 0.95, damp: 0.85, vel: 0.5 }]];
function padDown(k, vel) {
  flash(k);
  if (dr.who >= 0) { drumKeyOn(k, vel); return; }
  if (!want()) return;
  const [part, o] = PAD_PLAY[k]; drum(part, { vel, ...o });
}
const padHeld = new Map();
padsBox.addEventListener('pointerdown', e => {
  const p = e.target.closest('.pad'); if (!p) return; e.preventDefault();
  const r = p.getBoundingClientRect(), vel = clamp(1 - (e.clientY - r.top) / r.height, 0.2, 1);
  padHeld.set(e.pointerId, +p.dataset.k); padDown(+p.dataset.k, vel);
});
const padUp = e => { if (!padHeld.has(e.pointerId)) return; const k = padHeld.get(e.pointerId); padHeld.delete(e.pointerId); if (dr.who >= 0) drumKeyOff(k); };
addEventListener('pointerup', padUp); addEventListener('pointercancel', padUp);
function setPadNames() { padEls.forEach((p, k) => { p.textContent = dr.who >= 0 ? SLOTS[k] : PADS[k][0]; }); }
$('#ton-layout').addEventListener('click', e => {
  ton.pads = !ton.pads; e.currentTarget.textContent = ton.pads ? 'DRUMPAD' : 'PIANO';
  tonDemo.classList.toggle('pads-on', ton.pads);
  // on the pads, no scale, chords or arpeggio: what sounds on the keys stops
  for (const [, v] of sounding) v?.off(); sounding.clear(); pressed.clear(); arpNotes = []; refreshTon();
  if (!ton.pads) drumStop();
  $('#ton-cap').innerHTML = ton.pads
    ? 'Strike the pads, higher for louder. Choose a DRUMMER: the pads become grooves, fills, a break and an ending (also <kbd>A</kbd> to <kbd>K</kbd>). With LATCH a groove goes on until its pad again.'
    : 'Hold a few keys and read the box. Type <kbd>Dm7</kbd> into it, or <kbd>Bb/D</kbd>. The row of letters on your keyboard plays too. LAYOUT turns the keys into drum pads.';
});
$('#ton-drummer').addEventListener('click', e => {
  dr.who = dr.who + 1 >= DRUMMERS.length ? -1 : dr.who + 1;
  const b = e.currentTarget; b.textContent = dr.who >= 0 ? DRUMMERS[dr.who][0] : 'DRUMMER';
  b.title = dr.who >= 0 ? DRUMMERS[dr.who][1] : 'Off: the pads are the drums';
  b.classList.toggle('on', dr.who >= 0); $('#ton-dlatch').disabled = dr.who < 0;
  if (dr.who < 0) drumStop(); else paintPads();
  setPadNames();
});
$('#ton-dlatch').addEventListener('click', e => {
  dr.latch = !dr.latch; e.currentTarget.setAttribute('aria-pressed', String(dr.latch));
  if (!dr.latch && dr.key == null && !dr.fill) drumStop();
});

/* the computer's keys: the section most in view hears them */
let keysFor = null;
const io = new IntersectionObserver(es => es.forEach(x => {
  if (x.isIntersecting && x.intersectionRatio > 0.35) keysFor = x.target === tonDemo ? 't' : 'a';
  else if (keysFor === (x.target === tonDemo ? 't' : 'a')) keysFor = null;
}), { threshold: [0.35, 0.6] });
io.observe($('#writer').closest('figure')); io.observe(tonDemo);
const TONMAP = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16 };
const PADKEYS = 'asdfghjk';
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target.closest('input, textarea')) return;
  const k = e.key.toLowerCase();
  if (keysFor === 'a' && MINI_KEYS.includes(k)) { miniDown(MINI_KEYS.indexOf(k)); e.preventDefault(); }
  else if (keysFor === 't' && ton.pads && PADKEYS.includes(k)) { padDown(PADKEYS.indexOf(k), 0.8); e.preventDefault(); }
  else if (keysFor === 't' && !ton.pads && k in TONMAP) { want(); curVel = 0.75; pressed.set('k' + k, LO + TONMAP[k]); refreshTon(); e.preventDefault(); }
});
addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  if (MINI_KEYS.includes(k)) miniUp(MINI_KEYS.indexOf(k));
  if (ton.pads && PADKEYS.includes(k) && dr.who >= 0) drumKeyOff(PADKEYS.indexOf(k));
  if (pressed.delete('k' + k)) refreshTon();
});

/* ───────────── D · KLANG cards ───────────── */
// Violin
const vio = { bow: 0.5, contact: 0.4, vib: 0.35 };
const vCard = $('#card-violin');
function paintViolin() {
  const bowY = 60 + vio.contact * 52;
  $('.v-bow', vCard).setAttribute('y', bowY); $('.v-bow', vCard).setAttribute('height', 4 + vio.bow * 6);
  const a = 2 + vio.vib * 9; $('.v-wave', vCard).setAttribute('d', `M112 136 Q 122 ${136 - a} 132 136 T 152 136 T 172 136 T 192 136`);
}
$$('input', vCard).forEach(i => i.addEventListener('input', () => { vio[i.dataset.k] = +i.value; paintViolin(); vVoice?.set(); }));
paintViolin();
let vVoice = null;
function bowOn() {
  const a = want(); if (!a || vVoice) return;
  const t = a.currentTime, f = mtof(69);
  const osc = a.createOscillator(), lfo = a.createOscillator(), lg = a.createGain(), body = [280, 1050, 2900].map(fr => { const b = a.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = fr; b.Q.value = 2.5; b.gain.value = 7; return b; });
  const lp = a.createBiquadFilter(), g = a.createGain(), hiss = noise(a, 4), hg = a.createGain(), hf = a.createBiquadFilter();
  osc.type = 'sawtooth'; osc.frequency.value = f; lfo.frequency.value = 5.6; lfo.connect(lg); lg.connect(osc.frequency);
  lp.type = 'lowpass'; osc.connect(lp); lp.connect(body[0]); body[0].connect(body[1]); body[1].connect(body[2]); body[2].connect(g);
  hf.type = 'bandpass'; hf.frequency.value = 3500; hiss.loop = true; hiss.connect(hf); hf.connect(hg); hg.connect(g); g.connect(out);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.18);
  lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006 * vio.vib * 2, t + 0.6);
  const set = () => { lp.frequency.value = 1400 + vio.contact * 5000; hg.gain.value = 0.03 + (1 - vio.bow) * 0.12; lg.gain.value = f * 0.006 * vio.vib * 2; };
  set(); osc.start(t); lfo.start(t); hiss.start(t);
  vVoice = { set, off() { const n = a.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.3); [osc, lfo, hiss].forEach(s => s.stop(n + 0.35)); } };
  vCard.classList.add('bowing'); $('.bowpad', vCard).classList.add('down');
  if (!still) { const bow = $('.v-bow', vCard); let dir = 1, x = 0; vVoice.anim = setInterval(() => { x += dir * 3; if (Math.abs(x) > 24) dir = -dir; bow.style.transform = `translateX(${x}px)`; }, 30); }
}
function bowOff() { if (!vVoice) return; vVoice.off(); clearInterval(vVoice.anim); vVoice = null; $('.bowpad', vCard).classList.remove('down'); }
const pad = $('.bowpad', vCard);
pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); bowOn(); });
pad.addEventListener('pointerup', bowOff); pad.addEventListener('pointercancel', bowOff);
pad.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); bowOn(); } });
pad.addEventListener('keyup', bowOff);

// Timpani
const tim = { mallet: 0.5, ring: 0.6, spot: 0.25 };
const tCard = $('#card-timp');
function paintTimp() { const s = $('.t-spot', tCard); s.setAttribute('cx', 166 - tim.spot * 66); s.setAttribute('r', 4 + (1 - tim.mallet) * 8); }
$$('input', tCard).forEach(i => i.addEventListener('input', () => { tim[i.dataset.k] = +i.value; paintTimp(); }));
paintTimp();
function strike() {
  const a = want(); if (!a) return;
  const t = a.currentTime, f = mtof(43), dec = 0.6 + tim.ring * 3.2;
  [[1, 1], [1.504, 0.55 * (1 - tim.spot)], [1.742, 0.35 * (1 - tim.spot)], [2.0, 0.3 * (1 - tim.spot * 0.8)], [2.44, 0.2 * (1 - tim.spot)]].forEach(([r, amp]) => {
    const o = a.createOscillator(), g = a.createGain();
    o.frequency.setValueAtTime(f * r * 1.035, t); o.frequency.exponentialRampToValueAtTime(f * r, t + 0.18);
    o.connect(g); g.connect(out); env(g, t, 0.34 * amp, 0.004, dec * (r === 1 ? 1 : 0.6)); o.start(t); o.stop(t + dec + 0.1);
  });
  const n = noise(a, 0.2), lp = a.createBiquadFilter(), g = a.createGain();
  lp.type = 'lowpass'; lp.frequency.value = 600 + tim.mallet * 3500; n.connect(lp); lp.connect(g); g.connect(out);
  env(g, t, 0.25 * (0.4 + tim.spot), 0.001, 0.05 + tim.spot * 0.1); n.start(t);
  const ring = $('.t-ring', tCard); ring.classList.remove('go'); void ring.getBBox(); ring.style.setProperty('--ring-ms', Math.round(dec * 400) + 'ms'); ring.classList.add('go');
}
$('.timp-svg', tCard).addEventListener('pointerdown', strike);
$('.timp-svg', tCard).addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); strike(); } });

// Grand piano: a chord, its partials slightly stretched, the felt softening the attack, the lid the brightness
const gp = { felt: 0.35, lid: 0.7 };
const gCard = $('#card-grand');
function paintGrand() {
  $('.gp-lid', gCard).setAttribute('d', `M40 34 L${66 - gp.lid * 6} ${34 - gp.lid * 18} H${118 - gp.lid * 4} L132 34 Z`);
  $('.gp-pedal', gCard).setAttribute('r', 8 + gp.felt * 5);
}
$$('input', gCard).forEach(i => i.addEventListener('input', () => { gp[i.dataset.k] = +i.value; paintGrand(); }));
paintGrand();
function pianoNote(m, vel, when) {
  const a = ctx(); if (!a) return;
  const t = Math.max(a.currentTime, when), f = mtof(m), lp = a.createBiquadFilter(), g = a.createGain();
  lp.type = 'lowpass'; lp.frequency.value = 900 + gp.lid * 3200 + vel * 2400 - gp.felt * 1200; lp.connect(g); g.connect(out);
  env(g, t, 0.22 * vel, 0.002 + gp.felt * 0.012, 2.4 - m / 80);
  [[1, 1], [2.003, 0.5], [3.01, 0.25], [4.02, 0.14], [5.04, 0.08]].forEach(([r, amp]) => {
    const o = a.createOscillator(), og = a.createGain(); o.frequency.value = f * r; og.gain.value = amp * (1 - gp.felt * 0.5 * (r > 1));
    o.connect(og); og.connect(lp); o.start(t); o.stop(t + 3);
  });
}
function grandChord() {
  const a = want(); if (!a) return;
  const t = a.currentTime;
  [48, 55, 64, 67, 71, 74].forEach((m, i) => pianoNote(m, 0.55 + (i === 5 ? 0.2 : 0), t + i * 0.045));
  $$('.gp-ring', gCard).forEach((r, i) => { r.classList.remove('go'); void r.getBBox(); r.style.animationDelay = i * 120 + 'ms'; r.classList.add('go'); });
}
$('.play-art', gCard).addEventListener('pointerdown', grandChord);
$('.play-art', gCard).addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); grandChord(); } });

// Concert harp: strings to brush across, each a note of C major; red Cs, blue Fs, as on a real harp
const hp = { pluck: 0.5, ring: 0.6 };
const hCard = $('#card-harp'), hStrings = $('#harp-strings');
const HARP = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72];
const harpLines = HARP.map((m, i) => {
  const x = 50 + i * 7.6, y0 = 26, y1 = 126 - (x - 40) * 100 / 130;
  const g = svg('g', {}, hStrings);
  const l = svg('line', { x1: x, y1: y0, x2: x, y2: y1, class: m % 12 === 0 ? 'c' : m % 12 === 5 ? 'f' : '' }, g);
  svg('line', { x1: x, y1: y0, x2: x, y2: y1, class: 'h-hit' }, g);
  return { m, l, x, y: (y0 + y1) / 2 };
});
$$('input', hCard).forEach(i => i.addEventListener('input', () => { hp[i.dataset.k] = +i.value; }));
function pluck(k) {
  const a = want(); if (!a) return;
  const s = harpLines[k], t = a.currentTime, f = mtof(s.m), dec = 0.8 + hp.ring * 2.6;
  const o = a.createOscillator(), o2 = a.createOscillator(), lp = a.createBiquadFilter(), g = a.createGain();
  o.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2; lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1200 + hp.pluck * 5000, t); lp.frequency.exponentialRampToValueAtTime(500 + f, t + 0.4);
  const g2 = a.createGain(); g2.gain.value = 0.25 * hp.pluck;
  o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(out);
  env(g, t, 0.26, 0.003, dec); o.start(t); o2.start(t); o.stop(t + dec + 0.1); o2.stop(t + dec + 0.1);
  s.l.classList.add('go'); setTimeout(() => s.l.classList.remove('go'), 160);
  const dot = $('.h-dot', hCard); dot.setAttribute('cx', s.x); dot.setAttribute('cy', s.y);
}
let harpLast = -1, harpDown = false;
const harpSvg = $('.harp-svg', hCard);
const harpAt = e => {
  const r = harpSvg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 200;
  let best = -1, bd = 4.5; harpLines.forEach((s, i) => { const d = Math.abs(s.x - x); if (d < bd) { bd = d; best = i; } }); return best;
};
harpSvg.addEventListener('pointerdown', e => { harpDown = true; harpSvg.setPointerCapture(e.pointerId); const k = harpAt(e); harpLast = k; if (k >= 0) pluck(k); });
harpSvg.addEventListener('pointermove', e => {
  const k = harpAt(e); if (k < 0 || k === harpLast) return;
  // brushed across: every string between the last and this one sounds
  if (harpDown || e.pointerType === 'mouse') {
    if (harpLast >= 0 && harpDown) { const d = Math.sign(k - harpLast); for (let i = harpLast + d; i !== k; i += d) pluck(i); }
    if (harpDown) pluck(k);
  }
  harpLast = k;
});
const harpUp = () => { harpDown = false; };
harpSvg.addEventListener('pointerup', harpUp); harpSvg.addEventListener('pointercancel', harpUp);

// Marimba: rosewood bars over blue tubes; the mallet's hardness brings the fourth partial up
const mb = { mallet: 0.4, ring: 0.55 };
const mCard = $('#card-marimba'), mBars = $('#marimba-bars');
const MAR = [60, 62, 64, 67, 69, 72, 74];
const MCOL = ['var(--orange)', 'var(--red)', 'var(--ochre)', 'var(--orange)', 'var(--red)', 'var(--ochre)', 'var(--orange)'];
const marKeys = MAR.map((m, i) => {
  const x = 18 + i * 22, g = svg('g', { class: 'm-key', role: 'button', tabindex: 0, 'aria-label': NAMES[m % 12] }, mBars);
  svg('rect', { class: 'm-bar', x, y: 40, width: 18, height: 12, fill: MCOL[i] }, g);
  svg('rect', { class: 'm-tube', x: x + 6, y: 56, width: 5, height: 62 - i * 6 }, g);
  svg('rect', { x, y: 36, width: 18, height: 90, fill: 'transparent' }, g);
  g.addEventListener('pointerdown', () => strikeBar(i));
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); strikeBar(i); } });
  return { g, x };
});
$$('input', mCard).forEach(i => i.addEventListener('input', () => { mb[i.dataset.k] = +i.value; }));
function strikeBar(i) {
  const a = want(); if (!a) return;
  const t = a.currentTime, f = mtof(MAR[i]), dec = 0.35 + mb.ring * 1.4;
  [[1, 1, dec], [3.93, 0.15 + mb.mallet * 0.45, dec * 0.25], [9.2, mb.mallet * 0.12, 0.05]].forEach(([r, amp, d]) => {
    const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f * r;
    o.connect(g); g.connect(out); env(g, t, 0.3 * amp, 0.002, d); o.start(t); o.stop(t + d + 0.1);
  });
  const k = marKeys[i]; k.g.classList.add('go'); setTimeout(() => k.g.classList.remove('go'), 120);
  const mallet = $('.m-mallet', mCard); mallet.setAttribute('cx', k.x + 9); mallet.setAttribute('cy', 30);
  setTimeout(() => { mallet.setAttribute('cx', 172); mallet.setAttribute('cy', 112); }, 260);
}

// Trumpet: hold a valve; a brass tone that brightens as it swells
const tp = { tone: 0.5, vib: 0.3 };
const trCard = $('#card-trumpet');
const VALVE_NOTES = [70, 72, 74, 67];
$$('input', trCard).forEach(i => i.addEventListener('input', () => { tp[i.dataset.k] = +i.value; trVoice?.set(); }));
let trVoice = null, trBtn = null;
function trOn(v, btn) {
  const a = want(); if (!a) return;
  trOff();
  const t = a.currentTime, f = mtof(VALVE_NOTES[v]);
  const o = a.createOscillator(), lfo = a.createOscillator(), lg = a.createGain(), lp = a.createBiquadFilter(), g = a.createGain();
  o.type = 'sawtooth'; o.frequency.value = f; lfo.frequency.value = 5.4; lfo.connect(lg); lg.connect(o.frequency);
  lp.type = 'lowpass'; lp.Q.value = 2;
  lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(900 + tp.tone * 3800, t + 0.12);
  o.connect(lp); lp.connect(g); g.connect(out);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.06);
  lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.008 * tp.vib, t + 0.5);
  o.start(t); lfo.start(t);
  const set = () => { lp.frequency.value = 900 + tp.tone * 3800; lg.gain.value = f * 0.008 * tp.vib; };
  trVoice = { set, off() { const n = a.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.12); o.stop(n + 0.15); lfo.stop(n + 0.15); } };
  trBtn = btn; btn.classList.add('down'); trCard.classList.add('playing-tr');
  $$('.tr-valve', trCard).forEach(r => r.classList.toggle('down', +r.dataset.v === v));
}
function trOff() {
  if (!trVoice) return; trVoice.off(); trVoice = null; trBtn?.classList.remove('down'); trBtn = null;
  trCard.classList.remove('playing-tr'); $$('.tr-valve', trCard).forEach(r => r.classList.remove('down'));
}
$$('.valvepad button', trCard).forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); trOn(+b.dataset.v, b); });
  b.addEventListener('pointerup', trOff); b.addEventListener('pointercancel', trOff);
  b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); trOn(+b.dataset.v, b); } });
  b.addEventListener('keyup', trOff);
});

// Schranz: eight parts on a stage
const PARTS = [
  ['KICK', 'disc', 'var(--orange)', 0.18, 0.62, 92], ['SNARE', 'square', 'var(--blue)', 0.36, 0.32, 70], ['RIM', 'bar', 'var(--ink)', 0.47, 0.6, 60],
  ['CLAP', 'tri', 'var(--green)', 0.58, 0.28, 76], ['HAT', 'bars', 'var(--yellow)', 0.7, 0.2, 60], ['METAL', 'quarter', 'var(--pink)', 0.82, 0.36, 72],
  ['TOM', 'half', 'var(--teal)', 0.66, 0.7, 84], ['PERC', 'diamond', 'var(--ochre)', 0.88, 0.72, 56],
];
const stage = $('#stage');
const parts = PARTS.map(([name, shape, color, x, y, size]) => {
  const el = document.createElement('div'); el.className = 'part'; el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', name);
  const st = el.style; st.width = size + 'px'; st.height = size + 'px'; st.background = color;
  if (shape === 'disc') st.borderRadius = '50%';
  if (shape === 'bar') { st.width = size * 0.34 + 'px'; st.height = size * 1.5 + 'px'; }
  if (shape === 'tri') st.clipPath = 'polygon(50% 0, 100% 100%, 0 100%)';
  if (shape === 'bars') { st.background = `linear-gradient(90deg, ${color} 0 38%, transparent 38% 62%, ${color} 62%)`; st.height = size * 1.3 + 'px'; }
  if (shape === 'quarter') st.borderTopLeftRadius = '100%';
  if (shape === 'half') { st.height = size / 2 + 'px'; st.borderRadius = `${size}px ${size}px 0 0`; }
  if (shape === 'diamond') st.clipPath = 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)';
  el.innerHTML = `<span${color === 'var(--ink)' ? ' style="color:var(--paper)"' : ''}>${name}</span>`;
  stage.appendChild(el);
  return { name, el, x, y, r: size / 2 };
});
function stageSize() { const r = stage.getBoundingClientRect(); return [r.width, r.height]; }
function placeParts() {
  const [W, H] = stageSize();
  parts.forEach(p => { const w = p.el.offsetWidth, h = p.el.offsetHeight; p.el.style.left = (p.x * W - w / 2) + 'px'; p.el.style.top = (p.y * H - h / 2) + 'px'; });
  $$('.joint', stage).forEach(j => j.remove());
  for (const [a, b, rel] of pairs()) if (rel === 'meet') {
    const j = document.createElement('i'); j.className = 'joint'; j.style.left = ((a.x + b.x) / 2 * W) + 'px'; j.style.top = ((a.y + b.y) / 2 * H) + 'px'; stage.appendChild(j);
  }
}
function pairs() {
  const [W, H] = stageSize(), outp = [];
  for (let i = 0; i < parts.length; i++) for (let k = i + 1; k < parts.length; k++) {
    const a = parts[i], b = parts[k], d = Math.hypot((a.x - b.x) * W, (a.y - b.y) * H), touch = a.r + b.r;
    if (d < touch - 16) outp.push([a, b, 'press']); else if (d < touch + 6) outp.push([a, b, 'meet']);
  }
  return outp;
}
function hitPart(p, vel = 1) {
  want();
  const pr = pairs(), damp = pr.some(([a, b, r]) => r === 'press' && (a === p || b === p)) ? 1 : 0;
  drum(p.name, { light: 1 - p.y, pan: p.x * 2 - 1, vel, damp });
  p.el.classList.remove('hit'); void p.el.offsetWidth; p.el.classList.add('hit');
  if (vel > 0.5) pr.filter(([a, b, r]) => r === 'meet' && (a === p || b === p)).forEach(([a, b]) => { const o = a === p ? b : a; setTimeout(() => hitPart(o, 0.3), 12); });
}
parts.forEach(p => {
  let start = null;
  p.el.addEventListener('pointerdown', e => { e.preventDefault(); p.el.setPointerCapture(e.pointerId); start = { x: e.clientX, y: e.clientY, px: p.x, py: p.y, moved: false }; });
  p.el.addEventListener('pointermove', e => {
    if (!start) return; const [W, H] = stageSize(), dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) > 4) start.moved = true;
    if (start.moved) { p.x = clamp(start.px + dx / W, 0.05, 0.95); p.y = clamp(start.py + dy / H, 0.08, 0.92); placeParts(); }
  });
  p.el.addEventListener('pointerup', () => { if (start && !start.moved) hitPart(p); else if (start) hitPart(p, 0.8); start = null; });
  p.el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hitPart(p); } });
});
addEventListener('resize', placeParts);
requestAnimationFrame(placeParts);

/* ───────────── E · Sätze ───────────── */
const SATZE = { Intro: [67, 72, 74, 76], Hook: [72, 76, 79, 76], Verse: [69, 67, 65, 64] };
const SONG = [['Intro', false], ['Hook', true], ['Verse', false], ['Hook', true], ['Hook', true]];
const songBox = $('#song');
function miniStaff(notes, w = 140, h = 36) {
  const s = svg('svg', { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'none' });
  for (let i = 0; i < 5; i++) svg('line', { x1: 0, x2: w, y1: 6 + i * 6, y2: 6 + i * 6, stroke: 'var(--line)', 'stroke-width': 1 }, s);
  notes.forEach((m, i) => svg('ellipse', { cx: 14 + i * (w - 28) / 3, cy: 6 + 24 - (diat(m) - E4) * 3, rx: 4.2, ry: 3.2, fill: 'var(--ink)' }, s));
  return s;
}
function drawSong(flash) {
  songBox.replaceChildren();
  SONG.forEach(([name, link], i) => {
    const b = document.createElement('div'); b.className = 'block' + (link ? ' link' : '') + (flash && name === 'Hook' ? ' flash' : '');
    b.dataset.i = i; b.innerHTML = `<span class="nm">${name.toUpperCase()}</span>`; b.appendChild(miniStaff(SATZE[name]));
    songBox.appendChild(b);
  });
}
function drawHook() {
  const W = 520, s = svg('svg', { viewBox: `0 0 ${W} 96` }), top = 28;
  staffLines(svg('g', { class: 'staff' }, s), 0, W, top); glyph(s, '', 4, top + 3 * S);
  svg('line', { x1: W - 1, x2: W - 1, y1: top, y2: top + 4 * S, class: 'barline' }, s);
  SATZE.Hook.forEach((m, i) => {
    const g = svg('g', { tabindex: 0, role: 'button', 'aria-label': `Note ${i + 1}: move it up a step` }, s);
    const x = 70 + i * 110; note(g, x, m, 1, top);
    svg('rect', { x: x - 10, y: 0, width: 36, height: 96, fill: 'transparent' }, g);
    const bump = () => { want(); let d = diat(m) + 1; if (d > diat(81)) d = diat(72); SATZE.Hook[i] = fromDiat(d); glock(SATZE.Hook[i], 0.8); drawHook(); drawSong(true); };
    g.addEventListener('click', bump); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bump(); } });
    g.style.cursor = 'pointer';
  });
  $('#hook-edit').replaceChildren(s);
}
drawSong(); drawHook();
$('[data-play="song"]').addEventListener('click', e => toggle(e.currentTarget, {
  beats: SONG.length * 4, bpm: 116,
  onEighth: (b, when) => { if (b % 1) return; const [name] = SONG[Math.floor(b / 4)]; glock(SATZE[name][b % 4], 0.75, when); },
  onFrame: b => $$('.block', songBox).forEach((x, i) => x.classList.toggle('now', i === Math.floor(b / 4))),
  onStop: () => $$('.block', songBox).forEach(x => x.classList.remove('now')),
}));

/* ───────────── F · mixer ───────────── */
const STRIPS = [
  { name: 'Drums', c: 'var(--orange)', inp: 'Acoustic', dev: 'Kompressor', pos: 0.78 },
  { name: 'Bass', c: 'var(--blue)', inp: 'Bassgrund', dev: 'Valvo', pos: 0.72 },
  { name: 'Welthizer', c: 'var(--violet)', inp: 'Welthizer', dev: 'Nebel', pos: 0.66, output: true },
  { name: 'Vocoder', c: 'var(--pink)', inp: 'IN 1+2', dev: 'Vocoder (AU)', pos: 0.7 },
  { name: 'Widerschall', c: 'var(--teal)', inp: 'SEND', dev: 'Widerschall', pos: 0.6, send: true },
  { name: 'Master', c: 'var(--ink)', inp: '', dev: 'Klipper', pos: 0.8, master: true },
];
let midiTo = false;
const mixBox = $('#mixer');
const dbOf = p => p < 0.02 ? -Infinity : (p - 0.8) * 55;
STRIPS.forEach(s => {
  const el = document.createElement('div'); el.className = 'strip' + (s.send ? ' send' : '') + (s.master ? ' master' : '');
  el.style.setProperty('--c', s.c);
  const blank = '<div class="box" aria-hidden="true" style="visibility:hidden">·</div>';
  el.innerHTML = `<div class="nm">${s.name}</div>` + (s.master ? blank : `<div class="box">${s.inp}</div>`) + `<div class="box">${s.dev}</div>` +
    (s.output ? `<div class="box out" role="button" tabindex="0" aria-label="Output: Master. Activate to send its MIDI to the Vocoder">→ Master</div>` : s.master ? blank : `<div class="box">→ Master</div>`) +
    `<div class="fadwrap"><div class="fader" role="slider" tabindex="0" aria-label="${s.name} volume"><div class="cap"></div></div><div class="meter"><i></i></div></div>` +
    `<div class="db"></div>` + `<div class="msr"${s.master ? ' aria-hidden="true" style="visibility:hidden"' : ''}><span>M</span><span>S</span>${s.send || s.master ? '' : '<span>R</span>'}</div>`;
  mixBox.appendChild(el); s.el = el;
  const fad = $('.fader', el), cap = $('.cap', el);
  const paint = () => { cap.style.bottom = `calc(${s.pos * 100}% - 7px)`; const d = dbOf(s.pos); $('.db', el).textContent = d === -Infinity ? '−∞' : (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(1); fad.setAttribute('aria-valuenow', d.toFixed(1)); if (s.gain) s.gain.gain.value = s.pos < 0.02 ? 0 : Math.pow(10, d / 20); };
  const at = e => { const r = fad.getBoundingClientRect(); s.pos = clamp(1 - (e.clientY - r.top) / r.height, 0, 1); paint(); };
  fad.addEventListener('pointerdown', e => { e.preventDefault(); fad.setPointerCapture(e.pointerId); at(e); });
  fad.addEventListener('pointermove', e => { if (fad.hasPointerCapture(e.pointerId)) at(e); });
  fad.addEventListener('keydown', e => { if (e.key === 'ArrowUp') { s.pos = clamp(s.pos + 0.02, 0, 1); paint(); } if (e.key === 'ArrowDown') { s.pos = clamp(s.pos - 0.02, 0, 1); paint(); } });
  fad.addEventListener('dblclick', () => { s.pos = 0.8; paint(); });
  s.paint = paint; paint();
  const o = $('.out', el);
  if (o) { const flip = () => { midiTo = !midiTo; o.classList.toggle('on', midiTo); o.textContent = midiTo ? 'MIDI → Vocoder' : '→ Master'; }; o.addEventListener('click', flip); o.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } }); }
});
function mixGraph(a) {
  if (STRIPS[0].gain) return;
  const master = STRIPS[5]; master.gain = a.createGain(); master.an = a.createAnalyser(); master.gain.connect(master.an); master.an.connect(out);
  const send = STRIPS[4]; send.gain = a.createGain(); send.an = a.createAnalyser();
  // Widerschall, here: a modest feedback delay network standing in for the real thing
  const dl = [0.031, 0.047, 0.061].map(t => { const d = a.createDelay(1); d.delayTime.value = t * 3; const fb = a.createGain(); fb.gain.value = 0.55; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3800; d.connect(lp); lp.connect(fb); fb.connect(d); return [d, lp]; });
  send.in = a.createGain(); send.in.gain.value = 0.5; dl.forEach(([d, lp]) => { send.in.connect(d); lp.connect(send.gain); });
  send.gain.connect(send.an); send.an.connect(master.gain);
  STRIPS.slice(0, 4).forEach(s => { s.gain = a.createGain(); s.an = a.createAnalyser(); s.gain.connect(s.an); s.an.connect(master.gain); s.an.connect(send.in); });
  STRIPS.forEach(s => s.paint());
}
const BASSLINE = [36, 36, 43, 36, 41, 41, 43, 38], CHORDS = [[60, 64, 67, 71], [60, 64, 67, 71], [65, 69, 72, 76], [67, 71, 74, 77]];
function vocode(a, m, when) {
  const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
  o.type = 'sawtooth'; o.frequency.value = mtof(m); f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 900; f.Q.value = 6;
  o.connect(f); f.connect(g); g.connect(STRIPS[3].gain); env(g, when, 0.5, 0.01, 0.5); o.start(when); o.stop(when + 0.6);
}
const meterData = new Float32Array(1024);
$('[data-play="mixer"]').addEventListener('click', e => {
  const a = want(); if (!a) return; mixGraph(a);
  toggle(e.currentTarget, {
    beats: 8, bpm: 112,
    onEighth: (b, when) => {
      const step = Math.round(b * 2);
      if (step % 4 === 0) drum('KICK', { when, dest: STRIPS[0].gain, light: 0.4 });
      if (step % 8 === 4) drum('SNARE', { when, dest: STRIPS[0].gain, light: 0.5 });
      drum('HAT', { when, dest: STRIPS[0].gain, vel: step % 2 ? 0.45 : 0.7, light: 0.7 });
      if (step % 2 === 0) { const m = BASSLINE[(step / 2) % 8]; const o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = mtof(m); lp.type = 'lowpass'; lp.frequency.value = 500; o.connect(lp); lp.connect(g); g.connect(STRIPS[1].gain); env(g, when, 0.45, 0.005, 0.32); o.start(when); o.stop(when + 0.4); }
      if (step % 8 === 0) { const ch = CHORDS[(step / 8) % 4]; ch.forEach(m => glock(m - 12, 0.5, when, STRIPS[2].gain)); if (midiTo) ch.forEach(m => vocode(a, m - 12, when)); }
    },
    onFrame: () => STRIPS.forEach(s => {
      if (!s.an) return; s.an.getFloatTimeDomainData(meterData);
      let pk = 0; for (const v of meterData) pk = Math.max(pk, Math.abs(v));
      const db = 20 * Math.log10(pk + 1e-6), h = clamp((db + 48) / 54, 0, 1);
      const bar = $('.meter i', s.el); bar.style.height = (h * 100) + '%'; bar.style.background = db > -1 ? 'var(--red)' : 'var(--green)';
    }),
    onStop: () => STRIPS.forEach(s => { $('.meter i', s.el).style.height = '0'; }),
  });
});

/* ───────────── D · Widerschall ─────────────
   The reverb's card, simplified: the room's map (its size, and the edge where it has decayed),
   the decay over time (with the pre-delay), GRAIN, MOTION and MIX, and presets. Played, a phrase
   goes through a reverb built here from those settings (an impulse grown from them), not the
   app's own engine. */
const WPRE = [
  { name: 'FLOATING HALL', decay: 2.09, size: 38, pre: 0.06, dens: 65, mot: 11, depth: 43, mix: 0.25 },
  { name: 'STONE CHAPEL', decay: 4.6, size: 62, pre: 0.035, dens: 80, mot: 6, depth: 20, mix: 0.32 },
  { name: 'PLATE 140', decay: 1.4, size: 14, pre: 0.008, dens: 92, mot: 3, depth: 12, mix: 0.22 },
  { name: 'DARK CAVE', decay: 7.2, size: 76, pre: 0.12, dens: 30, mot: 24, depth: 70, mix: 0.4 },
  { name: 'SMALL ROOM', decay: 0.55, size: 9, pre: 0.004, dens: 55, mot: 2, depth: 8, mix: 0.18 },
];
const W = { ...WPRE[0], preset: 0, analog: true };
const wbox = $('#wider');
const wsvg = svg('svg', { viewBox: '0 0 1000 525', 'aria-hidden': 'true' }, wbox);
// where things are: the decay (0.3 to 10 s) along the room's map, time along the lower graph
const DEC = [0.3, 10], SIZE = [6, 80];
const decX = d => 150 + 470 * Math.log(d / DEC[0]) / Math.log(DEC[1] / DEC[0]);
const xDec = x => clamp(DEC[0] * Math.pow(DEC[1] / DEC[0], (x - 150) / 470), DEC[0], DEC[1]);
const sizeX = v => 50 + 250 * (v - SIZE[0]) / (SIZE[1] - SIZE[0]);
const xSize = x => clamp(SIZE[0] + (x - 50) / 250 * (SIZE[1] - SIZE[0]), SIZE[0], SIZE[1]);
const tX = t => 70 + 159 * (Math.log10(Math.max(t, 0.002)) + 2);
const xT = x => Math.pow(10, (x - 70) / 159 - 2);
const WDOFF = 70 * 2 * 0.43 * 0.57 + 120 * 0.43 * 0.43;
const st2 = (fill, stroke, w) => `fill:${fill};stroke:${stroke || 'none'};stroke-width:${w || 0}`;
function wdraw() {
  wsvg.textContent = '';
  const S = (tag, a) => svg(tag, a, wsvg);
  const T = (x, y, s, size, fill, anchor = 'start', weight = 400) => { const e = S('text', { x, y, 'font-size': size, 'font-weight': weight, 'text-anchor': anchor, style: `fill:${fill}` }); e.textContent = s; return e; };
  // the header and the place in KLANG
  S('rect', { x: 0, y: 0, width: 1000, height: 50, style: st2('var(--green)') });
  T(14, 34, 'Widerschall', 26, '#fff', 'start', 500);
  S('rect', { x: 952, y: 11, width: 28, height: 28, style: st2('#F3EEE1') });
  T(12, 80, 'EFFECT  ›  Diffusion', 18, 'var(--ink-soft)');
  // the room: nested blobs grown by its size, cut where the sound has decayed
  S('rect', { x: 32, y: 100, width: 673, height: 213, style: st2('var(--paper-2)') });
  const clip = S('clipPath', { id: 'wroom' }); svg('rect', { x: 32, y: 100, width: 673, height: 213 }, clip);
  const g = S('g', { 'clip-path': 'url(#wroom)' });
  const edge = decX(W.decay), k = 0.45 + 0.85 * (W.size - SIZE[0]) / (SIZE[1] - SIZE[0]);
  const blob = (sc, ph) => {
    let d = '';
    for (let i = 0; i <= 48; i++) {
      const a = i / 48 * Math.PI * 2, r = sc * (1 + 0.08 * Math.sin(a * 3 + ph) + 0.05 * Math.sin(a * 5 - ph));
      d += (i ? 'L' : 'M') + (210 + r * 1.35 * Math.cos(a)).toFixed(1) + ',' + (215 + r * Math.sin(a)).toFixed(1);
    }
    return d + 'Z';
  };
  [1, 0.82, 0.66, 0.5, 0.36].forEach((f, i) => svg('path', { d: blob(190 * k * f + 30, i * 0.9), style: st2('var(--blue)') + `;opacity:${0.18 + i * 0.13}` }, g));
  // the grain inside the room, as many points as it is dense
  const n = Math.round(10 + W.dens * 0.7);
  let sd = 7; const r1 = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) svg('circle', { cx: 40 + r1() * 660, cy: 105 + r1() * 205, r: 1.6, style: st2('#ffffff') + ';opacity:.55' }, g);
  // past the decay's edge, the paper again
  svg('path', { d: `M${edge},100 Q${edge + 70},200 ${edge + 120},313 L705,313 L705,100 Z`, style: st2('var(--paper-2)') }, g);
  S('path', { d: `M${edge},100 Q${edge + 70},200 ${edge + 120},313`, style: st2('none', 'var(--ink)', 2.5) });
  // the size: a dashed line from its triangle to the edge
  const sx = sizeX(W.size);
  S('line', { x1: 46, y1: 160, x2: edge + 22, y2: 160, style: st2('none', 'var(--yellow)', 2) + ';stroke-dasharray:8 6' });
  S('path', { d: `M${edge + 22 - 9},166 L${edge + 22},150 L${edge + 22 + 9},166 Z`, style: st2('var(--yellow)') });
  S('path', { d: `M${edge + 98 - 8},260 L${edge + 98},245 L${edge + 98 + 8},260 Z`, style: st2('var(--yellow)') });
  const tri = S('path', { class: 'h', 'data-h': 'size', d: `M${sx - 12},168 L${sx},146 L${sx + 12},168 Z`, style: st2('var(--yellow)', 'var(--ink)', 0.8) });
  tri.appendChild(document.createElementNS(NS, 'title')).textContent = 'Size';
  S('circle', { cx: 46, cy: 253, r: 7, style: st2('var(--blue)') });
  // the decay: a point on the edge, with its time
  const dy = 193, dx = edge + WDOFF; // (on the curve, at about 0.43 of its height)
  S('circle', { class: 'h', 'data-h': 'decay', cx: dx, cy: dy, r: 10, style: st2('var(--blue)', 'var(--paper)', 2) });
  T(dx + 18, dy + 7, W.decay.toFixed(2) + ' s', 20, 'var(--ink)');
  // the decay over time, the early reflections ticked under it
  S('rect', { x: 32, y: 321, width: 673, height: 97, style: st2('var(--paper-2)') });
  const px = tX(W.pre), ex = tX(W.pre + W.decay * 0.9);
  S('path', { d: `M${px - 20},383 C${px},340 ${px + 30},333 ${px + 80},333 C${(px + ex) / 2},333 ${ex - 40},350 ${ex},383 Z`, style: st2('var(--blue)') + ';opacity:.5' });
  S('line', { x1: 46, y1: 383, x2: 680, y2: 383, style: st2('none', 'var(--ink)', 1.4) });
  [[0.01, '10 ms'], [0.1, '100 ms'], [1, '1 s'], [10, '10 s']].forEach(([t, l]) => { S('line', { x1: tX(t), y1: 379, x2: tX(t), y2: 387, style: st2('none', 'var(--ink)', 1.2) }); T(tX(t), 412, l, 12, 'var(--ink-soft)', 'middle'); });
  ['L', 'R', 'R>L', 'L>R', 'R2', 'L2'].forEach((l, i) => { const x = 48 + i * (6 + W.size * 0.45); S('line', { x1: x, y1: 381, x2: x, y2: 386, style: st2('none', 'var(--ink-soft)', 1.4) }); T(x, 398, l, 10, 'var(--ink-soft)', 'middle'); });
  S('line', { x1: 46, y1: 352, x2: px, y2: 352, style: st2('none', 'var(--pink)', 2) });
  S('path', { class: 'h', 'data-h': 'pre', d: `M${px},341 L${px + 11},352 L${px},363 L${px - 11},352 Z`, style: st2('var(--pink)', 'var(--paper)', 1.5) });
  T(px + 16, 345, Math.round(W.pre * 1000) + ' ms', 12, 'var(--ink-soft)');
  // GRAIN: points as dense as the sound, the diamond on its edge
  S('rect', { x: 713, y: 100, width: 134, height: 153, style: st2('var(--paper-2)') });
  T(723, 120, 'GRAIN', 11, 'var(--ink-soft)', 'start', 500);
  S('rect', { x: 723, y: 128, width: 113, height: 100, style: st2('var(--blue)') + ';opacity:.6' });
  const step = 30 - W.dens * 0.17, rad = step * 0.32;
  for (let y = 128 + step / 2; y < 228; y += step) for (let x = 723 + step / 2 * (((y - 128) / step | 0) % 2 ? 1 : 0.4); x < 836; x += step) S('circle', { cx: x, cy: y, r: rad, style: st2('#ffffff') + ';opacity:.45' });
  const gy = 228 - W.dens;
  S('path', { class: 'h', 'data-h': 'dens', d: `M836,${gy - 10} L846,${gy} L836,${gy + 10} L826,${gy} Z`, style: st2('var(--pink)', 'var(--paper)', 1.5) });
  T(723, 245, Math.round(W.size) + ' m', 12, 'var(--ink)'); T(836, 245, String(Math.round(W.dens)), 12, 'var(--ink)', 'end');
  // MOTION: how fast (across) and how much (up) the tail moves
  S('rect', { x: 713, y: 262, width: 134, height: 156, style: st2('var(--paper-2)') });
  T(723, 282, 'MOTION', 11, 'var(--ink-soft)', 'start', 500);
  S('rect', { x: 723, y: 292, width: 113, height: 98, style: st2('color-mix(in oklab, var(--paper-2) 80%, var(--ink) 8%)') });
  const mx = 723 + (W.mot - 1) / 39 * 113, my = 390 - W.depth / 100 * 98;
  S('path', { class: 'h', 'data-h': 'motion', d: `M${mx},${my - 10} L${mx + 10},${my} L${mx},${my + 10} L${mx - 10},${my} Z`, style: st2('var(--green)', 'var(--paper)', 1.5) });
  S('circle', { cx: mx + 7, cy: my - 6, r: 3.5, style: st2('var(--green)') });
  T(723, 409, Math.round(W.mot) + ' ms', 12, 'var(--ink)'); T(836, 409, String(Math.round(W.depth)), 12, 'var(--ink)', 'end');
  // MIX: a knob, its arc in orange
  S('rect', { x: 855, y: 100, width: 105, height: 318, style: st2('var(--paper-2)') });
  const kx = 907, ky = 233, a0 = 135, a1 = a0 + 270 * W.mix;
  const pt = (a, r) => [kx + r * Math.cos(a * Math.PI / 180), ky + r * Math.sin(a * Math.PI / 180)];
  const arcD = (from, to, r) => { const [x0, y0] = pt(from, r), [x1, y1] = pt(to, r); return `M${x0},${y0} A${r},${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x1},${y1}`; };
  S('path', { d: arcD(a0, a0 + 270, 40), style: st2('none', 'var(--rule)', 5) });
  if (W.mix > 0.005) S('path', { d: arcD(a0, a1, 40), style: st2('none', 'var(--orange)', 5) });
  S('circle', { class: 'h', 'data-h': 'mix', cx: kx, cy: ky, r: 31, style: st2('var(--ink)') });
  const [hx0, hy0] = pt(a1, 10), [hx1, hy1] = pt(a1, 25);
  S('line', { x1: hx0, y1: hy0, x2: hx1, y2: hy1, style: st2('none', 'var(--paper)', 3.5) + ';pointer-events:none' });
  T(kx, 291, 'MIX', 11, 'var(--ink-soft)', 'middle', 500); T(kx, 310, Math.round(W.mix * 100) + ' %', 15, 'var(--ink)', 'middle');
  const an = S('g', { class: 'btn', 'data-b': 'analog' });
  svg('circle', { cx: 890, cy: 324, r: 6, style: st2(W.analog ? 'var(--orange)' : 'none', 'var(--orange)', 1.5) }, an);
  const at2 = svg('text', { x: 901, y: 328, 'font-size': 11, style: 'fill:var(--ink-soft)' }, an); at2.textContent = 'analog';
  // presets and REMOVE
  const btn = (x, w, label, key, fill) => {
    const b = S('g', { class: 'btn', 'data-b': key });
    svg('rect', { x, y: 465, width: w, height: 43, style: st2(fill || 'var(--paper)', 'var(--ink)', 2) }, b);
    const t = svg('text', { x: x + w / 2, y: 494, 'font-size': 20, 'text-anchor': 'middle', style: `fill:${fill ? '#fff' : 'var(--ink)'};letter-spacing:.04em` }, b); t.textContent = label;
  };
  btn(13, 40, '◀', 'prev'); btn(59, 381, WPRE[W.preset].name, 'none', 'var(--green)'); btn(446, 41, '▶', 'next'); btn(505, 475, 'REMOVE', 'none');
  wsvg.setAttribute('aria-label', `Widerschall: ${WPRE[W.preset].name}, decay ${W.decay.toFixed(2)} s, size ${Math.round(W.size)} m, pre-delay ${Math.round(W.pre * 1000)} ms, mix ${Math.round(W.mix * 100)} %`);
}
// dragging: each handle moves its own setting; ◀ ▶ glide to a preset
const wpt = e => { const p = wsvg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(wsvg.getScreenCTM().inverse()); };
let wdrag = null, wmix0 = 0, wy0 = 0;
function wset(h, p) {
  if (h === 'decay') W.decay = xDec(p.x - WDOFF);
  else if (h === 'size') W.size = xSize(p.x);
  else if (h === 'pre') W.pre = clamp(xT(p.x), 0, 0.3);
  else if (h === 'dens') W.dens = clamp(228 - p.y, 0, 100);
  else if (h === 'motion') { W.mot = clamp(1 + (p.x - 723) / 113 * 39, 1, 40); W.depth = clamp((390 - p.y) / 98 * 100, 0, 100); }
  else if (h === 'mix') W.mix = clamp(wmix0 + (wy0 - p.y) / 160, 0, 1);
  wdraw(); wtune();
}
function wglide(to) {
  const from = { ...W }, keys = ['decay', 'size', 'pre', 'dens', 'mot', 'depth', 'mix'], t0 = performance.now();
  W.preset = to;
  const step = now => {
    const u = still ? 1 : clamp((now - t0) / 260, 0, 1), e = 1 - Math.pow(1 - u, 3);
    keys.forEach(k => { W[k] = from[k] + (WPRE[to][k] - from[k]) * e; });
    wdraw();
    if (u < 1) requestAnimationFrame(step); else wtune();
  };
  requestAnimationFrame(step);
}
wsvg.addEventListener('pointerdown', e => {
  const h = e.target.closest('[data-h]'), b = e.target.closest('[data-b]');
  if (b) {
    const k = b.dataset.b;
    if (k === 'prev') wglide((W.preset + WPRE.length - 1) % WPRE.length);
    if (k === 'next') wglide((W.preset + 1) % WPRE.length);
    if (k === 'analog') { W.analog = !W.analog; wdraw(); wtune(); }
    return;
  }
  if (!h) return;
  e.preventDefault(); wsvg.setPointerCapture(e.pointerId);
  wdrag = h.dataset.h; const p = wpt(e); wmix0 = W.mix; wy0 = p.y;
  if (wdrag !== 'mix') wset(wdrag, p);
});
wsvg.addEventListener('pointermove', e => { if (wdrag) wset(wdrag, wpt(e)); });
const wup = () => { wdrag = null; };
wsvg.addEventListener('pointerup', wup); wsvg.addEventListener('pointercancel', wup);
wsvg.addEventListener('dblclick', e => { const h = e.target.closest('[data-h]'); if (!h) return; const p = WPRE[W.preset], k = h.dataset.h; if (k === 'motion') { W.mot = p.mot; W.depth = p.depth; } else if (k === 'dens') W.dens = p.dens; else W[k] = p[k]; wdraw(); wtune(); });
wdraw();

// the sound: an impulse grown from the settings (early reflections spaced by the size, a tail
// as long as the decay, as grainy as GRAIN, darkening as it falls), a moving delay for MOTION
let WA = null, wtimer = 0;
function wgraph(a) {
  if (WA) return WA;
  WA = { in: a.createGain(), dry: a.createGain(), wet: a.createGain(), conv: a.createConvolver(), mod: a.createDelay(0.1), lfo: a.createOscillator(), dep: a.createGain(), warm: a.createBiquadFilter() };
  WA.warm.type = 'lowshelf'; WA.warm.frequency.value = 300;
  WA.in.connect(WA.dry); WA.dry.connect(out);
  WA.in.connect(WA.mod); WA.mod.connect(WA.conv); WA.conv.connect(WA.warm); WA.warm.connect(WA.wet); WA.wet.connect(out);
  WA.lfo.connect(WA.dep); WA.dep.connect(WA.mod.delayTime); WA.lfo.start();
  wimpulse(a); wtune();
  return WA;
}
function wimpulse(a) {
  const sr = a.sampleRate, len = Math.floor(sr * Math.min(8, W.pre + W.decay * 1.1 + 0.05)), buf = a.createBuffer(2, len, sr);
  const pre = Math.floor(W.pre * sr), dens = 0.04 + Math.pow(W.dens / 100, 2) * 0.96;
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let lp = 0;
    for (let i = 0; i < 6; i++) { const at = pre + Math.floor(sr * (0.004 + W.size * 0.0004 * (i + 1) * (1 + 0.13 * ch))); if (at < len) d[at] += (i % 2 === ch ? 0.7 : 0.4) * (1 - i * 0.12); }
    for (let i = pre; i < len; i++) {
      const t = (i - pre) / sr, fall = Math.exp(-6.9 * t / W.decay);
      const c = 0.5 - 0.42 * Math.min(1, t / W.decay);           // darker as it falls
      const x = Math.random() < dens ? (Math.random() * 2 - 1) / Math.sqrt(dens) : 0;
      lp += c * (x - lp); d[i] += lp * fall * 0.35 * Math.min(1, t / 0.02 + 0.1);
    }
  }
  WA.conv.buffer = buf;
}
function wtune() {
  if (!WA) return;
  const a = ac, t = a.currentTime;
  WA.wet.gain.setTargetAtTime(Math.sin(W.mix * Math.PI / 2) * 1.4, t, 0.05);
  WA.dry.gain.setTargetAtTime(Math.cos(W.mix * Math.PI / 2), t, 0.05);
  WA.mod.delayTime.setTargetAtTime(W.mot / 1000, t, 0.05);
  WA.lfo.frequency.setTargetAtTime(0.2 + W.depth / 100 * 1.3, t, 0.05);
  WA.dep.gain.setTargetAtTime(Math.min(W.mot / 1000 * 0.9, 0.002 * W.depth / 100 + 0.0002), t, 0.05);
  WA.warm.gain.setTargetAtTime(W.analog ? 3 : 0, t, 0.05);
  clearTimeout(wtimer); wtimer = setTimeout(() => wimpulse(a), 140);
}
const WPHRASE = [[0, 67], [1, 71], [1.5, 74], [2, 79], [4, 72], [5, 76], [5.5, 79], [6, 84]];
$('[data-play="wider"]').addEventListener('click', e => {
  const a = want(); if (!a) return; wgraph(a);
  toggle(e.currentTarget, { beats: 12, bpm: 76, onEighth: (b, when) => WPHRASE.filter(n => n[0] === b).forEach(n => glock(n[1] - 12, 0.8, when, WA.in)) });
});

/* ───────────── the title page's forms ───────────── */
if (!still) {
  const forms = $$('.f');
  const k = forms.map((_, i) => [(i % 2 ? 1 : -1) * (0.05 + i * 0.012), (i % 3 - 1) * 0.04, (i % 2 ? -1 : 1) * (2 + i)]);
  let mx = 0, my = 0, raf = 0;
  const paintForms = () => { raf = 0; const y = scrollY; forms.forEach((f, i) => { f.style.transform = `translate(${mx * k[i][2] + y * k[i][1] * 4}px, ${y * k[i][0] * 3 + my * k[i][2]}px) rotate(${y * k[i][0] * 0.5}deg)`; }); };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(paintForms); }, { passive: true });
  addEventListener('pointermove', e => { mx = (e.clientX / innerWidth - 0.5); my = (e.clientY / innerHeight - 0.5); if (!raf) raf = requestAnimationFrame(paintForms); }, { passive: true });
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { stopAll(); bowOff(); } });
})();
