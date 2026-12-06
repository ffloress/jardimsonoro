// Tonsetzer · the page. Every demonstration here behaves as the app does, in miniature: the score
// breaking into systems, the pencil and its ghost, REC with a bar of count-in, TON's keys and
// stages, three KLANG cards, Sätze linked, a mixer. Sound is made in the browser (Web Audio),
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
// An original tune, eight bars in C: [beat, beats, midi]
const TUNE = [
  [0, 1, 76], [1, .5, 74], [1.5, .5, 72], [2, 1, 74], [3, 1, 67],
  [4, 2, 72], [6, 1, 76], [7, 1, 79],
  [8, 1, 81], [9, .5, 79], [9.5, .5, 77], [10, 1, 76], [11, 1, 74],
  [12, 3, 76],
  [16, 1, 77], [17, .5, 76], [17.5, .5, 74], [18, 1, 76], [19, 1, 72],
  [20, 1, 74], [21, 1, 71], [22, 2, 67],
  [24, 1, 69], [25, .5, 72], [25.5, .5, 76], [26, 1, 74], [27, 1, 71],
  [28, 4, 72],
];
const BARS = 8;
const sysBox = $('#systems');
let sysGeom = null;
function drawSystems() {
  const per = +$('#bpl').value; $('#bpl-out').textContent = per;
  const W = 1000, left = 62, lineH = 108, top0 = 26, lines = Math.ceil(BARS / per);
  const s = svg('svg', { viewBox: `0 0 ${W} ${lines * lineH + 10}` });
  const bw = (W - left - 4) / per;
  sysGeom = { per, left, bw, lineH, top0, lines };
  for (let L = 0; L < lines; L++) {
    const top = top0 + L * lineH, g = svg('g', {}, s), st = svg('g', { class: 'staff' }, g);
    const nbars = Math.min(per, BARS - L * per), x1 = left + nbars * bw;
    staffLines(st, 0, x1, top);
    glyph(g, '', 4, top + 3 * S);
    if (L === 0) { glyph(g, '', 38, top + S); glyph(g, '', 38, top + 3 * S); }
    svg('text', { x: 0, y: top - 12, class: 'sysnum' }, g).textContent = L * per + 1;
    for (let b = 0; b <= nbars; b++) svg('line', { x1: left + b * bw, x2: left + b * bw, y1: top, y2: top + 4 * S, class: 'barline' }, g);
    if (L === lines - 1) svg('rect', { x: x1 - 4, y: top, width: 4, height: 4 * S, class: 'beam' }, g);
    for (let b = 0; b < nbars; b++) {
      const bar = L * per + b, bx = left + b * bw;
      const xs = beat => bx + 18 + (beat / 4) * (bw - 30);
      const inBar = TUNE.filter(n => n[0] >= bar * 4 && n[0] < bar * 4 + 4);
      // rests in the gaps
      let at = 0;
      for (const n of inBar) { const r = n[0] - bar * 4; if (r > at) rest(g, xs(at), r - at >= 1 ? 1 : 0.5, top); at = r + n[1]; }
      if (at < 4) rest(g, xs(at), 4 - at >= 2 && at % 2 === 0 ? 2 : 1, top);
      // eighth pairs in one beat take a beam
      for (let i = 0; i < inBar.length; i++) {
        const n = inBar[i], m = inBar[i + 1], beat = n[0] - bar * 4;
        if (n[1] === .5 && m && m[1] === .5 && Math.floor(beat) === Math.floor(m[0] - bar * 4) && beat % 1 === 0) {
          const up = (diat(n[2]) + diat(m[2])) / 2 < E4 + 4;
          const a = note(g, xs(beat), n[2], .5, top, { up, flag: false }), c = note(g, xs(m[0] - bar * 4), m[2], .5, top, { up, flag: false });
          const ey = up ? Math.min(a.sy, c.sy) : Math.max(a.sy, c.sy);
          // flat beam: both stems reach it
          $$('line.stem', g).slice(-2).forEach(l => l.setAttribute('y2', ey));
          svg('polygon', { class: 'beam', points: `${a.sx},${ey} ${c.sx},${ey} ${c.sx},${ey + (up ? 5 : -5)} ${a.sx},${ey + (up ? 5 : -5)}` }, g);
          i++;
        } else note(g, xs(beat), n[2], n[1], top);
      }
    }
  }
  s.appendChild(svg('line', { class: 'playhead', x1: -10, x2: -10, y1: 0, y2: 0, id: 'ph-a' }));
  sysBox.replaceChildren(s);
}
if (matchMedia('(max-width: 700px)').matches) $('#bpl').value = 2;
$('#bpl').addEventListener('input', drawSystems);
drawSystems();
function placeHeadA(beat) {
  const ph = $('#ph-a'); if (!ph || !sysGeom) return;
  if (beat == null) { ph.setAttribute('x1', -10); ph.setAttribute('x2', -10); return; }
  const { per, left, bw, lineH, top0 } = sysGeom, bar = Math.floor(beat / 4), L = Math.floor(bar / per);
  const x = left + (bar % per) * bw + 18 + ((beat % 4) / 4) * (bw - 30), top = top0 + L * lineH;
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
  beats: BARS * 4, bpm: 104,
  onEighth: (b, when) => TUNE.filter(n => n[0] === b).forEach(n => glock(n[2], 0.75, when)),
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
  // on the keys in view: the bass (or the root) from C4, the rest stacked above it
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
  ['POP', d => (d === 0 || d === 3 ? [0, 2, 4, 8] : [0, 2, 4, 7])], ['NUSOUL', () => [0, 2, 4, 6, 8]],
  ['BELLEPOQUE', () => [0, 4, 5, 8, 9]], ['BOSSA', () => [0, 2, 6, 8]], ['BEBOP', () => [0, 2, 6, 8, 12]],
  ['DUKE', () => [0, 2, 4, 5]], ['WONDER', () => [0, 3, 4, 6, 10]], ['ELTON', () => [-7, 0, 2, 4]], ['HOUSE', () => [2, 4, 6, 8]],
];
const SWINGS = [0.5, 0.54, 0.58, 0.62, 0.66, 0.71, 0.75];
const ton = { mode: 0, scale: 0, style: 0, arp: false, swing: 0 };
const LO = 60, narrow = matchMedia('(max-width: 640px)');
const tonBox = $('#ton');
let keyEls = {};
function buildTon() {
  const oct = narrow.matches ? 1 : 2, hi = LO + oct * 12;
  tonBox.replaceChildren(); keyEls = {};
  const top = document.createElement('div'), bot = document.createElement('div');
  top.className = bot.className = 'row';
  const naturals = []; for (let m = LO; m <= hi; m++) if (![1, 3, 6, 8, 10].includes(m % 12)) naturals.push(m);
  const cols = naturals.length * 2;
  top.style.gridTemplateColumns = bot.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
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
// what sounds: the stages' output
const sounding = new Map(); // midi → voice
const pressed = new Map();  // pointer or key → input midi
let lastChord = null, liveTimer = 0, arpTimer = null, arpStep = 0, arpNote = null, ghostKeys = [];
function stageOut(inputs) {
  let notes = [...inputs];
  if (ton.mode === 1) {
    const [, root, steps] = SCALES[ton.scale];
    const ok = m => steps.includes(((m - root) % 12 + 12) % 12);
    notes = notes.map(m => { for (let d = 0; d < 7; d++) { if (ok(m - d)) return m - d; if (ok(m + d + 1) && d + 1 < d + 2) { if (ok(m + d)) return m + d; } } return m; });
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
  if (ton.arp) { arpNotes = stageOut(inputs); ensureArp(); paintTon(); readChord(arpNotes, true); return; }
  const want_ = stageOut(inputs);
  for (const [m, v] of sounding) if (!want_.includes(m)) { v?.off(); sounding.delete(m); }
  for (const m of want_) if (!sounding.has(m)) sounding.set(m, keyVoice(m, curVel));
  paintTon(); readChord(want_, inputs.length > 0);
}
let curVel = 0.7, arpNotes = [];
function readChord(notes, live) {
  const nm = nameChord(notes);
  const box = $('#chordbox'), inp = $('#chord-in');
  if (nm && nm !== lastChord) { lastChord = nm; if (document.activeElement !== inp) inp.value = nm; ghostKeys = []; }
  box.classList.toggle('live', live);
  clearTimeout(liveTimer); if (live) liveTimer = setTimeout(() => box.classList.remove('live'), 600);
}
function paintTon() {
  const [, root, steps] = SCALES[ton.scale];
  for (const m in keyEls) {
    const k = keyEls[m], mm = +m, rel = ((mm - root) % 12 + 12) % 12;
    const lit = ton.arp ? arpNote === mm : sounding.has(mm);
    k.classList.toggle('down', lit);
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
const upPtr = e => { if (pressed.delete('p' + e.pointerId)) { if (!pressed.size && ton.arp) arpNotes = []; refreshTon(); } };
tonBox.addEventListener('pointerup', upPtr); tonBox.addEventListener('pointercancel', upPtr);
$('#ton-mode').addEventListener('click', e => {
  ton.mode = (ton.mode + 1) % 3; const b = e.currentTarget, o = $('#ton-opt');
  b.textContent = ['OFF', 'SCALE', 'CHORDS'][ton.mode];
  b.className = 'chip' + ['', ' mode-scale', ' mode-chords'][ton.mode];
  o.disabled = ton.mode === 0; o.textContent = ton.mode === 1 ? SCALES[ton.scale][0] : ton.mode === 2 ? STYLES[ton.style][0] : 'SCALE · STYLE';
  refreshTon();
});
$('#ton-opt').addEventListener('click', e => {
  if (ton.mode === 1) ton.scale = (ton.scale + 1) % SCALES.length; else ton.style = (ton.style + 1) % STYLES.length;
  e.currentTarget.textContent = ton.mode === 1 ? SCALES[ton.scale][0] : STYLES[ton.style][0]; refreshTon();
});
$('#ton-arp').addEventListener('click', e => {
  ton.arp = !ton.arp; e.currentTarget.setAttribute('aria-pressed', String(ton.arp)); $('#ton-swing').disabled = !ton.arp;
  for (const [, v] of sounding) v?.off(); sounding.clear(); arpStep = 0; refreshTon();
});
$('#ton-swing').addEventListener('click', e => { ton.swing = (ton.swing + 1) % SWINGS.length; e.currentTarget.textContent = `SWING ${Math.round(SWINGS[ton.swing] * 100)}%`; });
$('#chord-in').addEventListener('input', e => {
  const notes = parseChord(e.target.value); ghostKeys = notes || []; paintTon();
});
buildTon();

/* the computer's keys: the section most in view hears them */
let keysFor = null;
const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting && x.intersectionRatio > 0.35) keysFor = x.target.id; }), { threshold: [0.35, 0.6] });
io.observe($('#b')); io.observe($('#c'));
const TONMAP = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16 };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target.closest('input, textarea')) return;
  const k = e.key.toLowerCase();
  if (keysFor === 'b' && MINI_KEYS.includes(k)) { miniDown(MINI_KEYS.indexOf(k)); e.preventDefault(); }
  else if (keysFor === 'c' && k in TONMAP) { want(); curVel = 0.75; pressed.set('k' + k, LO + TONMAP[k]); refreshTon(); e.preventDefault(); }
});
addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  if (MINI_KEYS.includes(k)) miniUp(MINI_KEYS.indexOf(k));
  if (pressed.delete('k' + k)) { if (!pressed.size && ton.arp) arpNotes = []; refreshTon(); }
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
