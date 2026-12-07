/* Harmonices Looper, a small sky to play with: a sketch of the app in the browser, not its engine.
   A soft pad plays phrases into a few delay lines of prime lengths (in milliseconds); each program
   wires them differently, as the app's constellations do. The bodies are its controls: drag one
   along its orbit (ORBIT: how much survives each pass; MIX: the memory against the pad; DILATION:
   the speed of everything). ECLIPSE freezes the memory; CLEAR empties it. */
(() => {
  const cv = document.getElementById('sky');
  if (!cv) return;
  const g = cv.getContext('2d');
  const $ = s => document.querySelector(s);
  const PROGRAMS = [
    { name: 'Binary', word: 'Two long echoes that never meet the same way twice', lines: [2003, 2371], ring: false },
    { name: 'Trapezium', word: 'Four lines feeding each other in a ring', lines: [887, 1301, 1747, 2393], ring: true },
    { name: 'Nebula', word: 'A reverberation the size of a small county', lines: [149, 211, 293, 383, 499, 601, 773, 911], ring: true, wash: true },
    { name: 'Stardust', word: 'Grains, scattered and drifting', lines: [53, 89, 131, 179, 233, 307], ring: false, grains: true },
    { name: 'Pulsar', word: 'A loop that keeps time, more or less', lines: [4801], ring: false, loop: true },
  ];
  const st = { prog: 0, orbit: 0.72, mix: 0.6, dil: 0.5, playing: false, eclipse: false };
  let A = null, net = null, padBus, inGate, wet, dry, master, an, phraseTimer = null, chordIx = 0;

  /* ---------- sound ---------- */
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const CHORDS = [[48, 55, 62, 64, 71], [45, 52, 59, 60, 67], [41, 48, 55, 57, 64], [43, 50, 57, 59, 66]];
  function audio() {
    if (A) return A;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    A = new C();
    master = A.createGain(); master.gain.value = 0.8;
    const comp = A.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(A.destination);
    an = A.createAnalyser(); an.fftSize = 512; padBus = A.createGain();
    padBus.connect(an);
    inGate = A.createGain(); padBus.connect(inGate);
    dry = A.createGain(); wet = A.createGain();
    padBus.connect(dry); dry.connect(master); wet.connect(master);
    build();
    return A;
  }
  /** The memory for the program chosen: delay lines (their lengths scaled by DILATION), each panned,
      fed back on itself or around a ring. */
  function build() {
    const p = PROGRAMS[st.prog], t = A.currentTime;
    if (net) {
      const old = net; old.out.gain.setTargetAtTime(0, t, 0.25);
      setTimeout(() => { try { inGate.disconnect(old.in); } catch (e) {} old.nodes.forEach(n => { try { n.disconnect(); } catch (e) {} }); }, 1600);
    }
    const n = { in: A.createGain(), out: A.createGain(), lines: [], nodes: [] };
    n.out.gain.value = 0; n.out.gain.setTargetAtTime(1, t + 0.3, 0.3);
    inGate.connect(n.in); n.out.connect(wet);
    const k = p.lines.length;
    p.lines.forEach((ms, i) => {
      const d = A.createDelay(6), fb = A.createGain(), lp = A.createBiquadFilter(), pan = A.createStereoPanner ? A.createStereoPanner() : A.createGain();
      lp.type = 'lowpass'; lp.frequency.value = p.grains ? 6000 : p.wash ? 4200 : 5200;
      if (pan.pan) pan.pan.value = k === 1 ? 0 : -0.85 + 1.7 * i / (k - 1);
      n.in.connect(d); d.connect(lp); lp.connect(pan); pan.connect(n.out); lp.connect(fb);
      const line = { ms, d, fb, lp, pan, phase: Math.random() };
      if (p.grains) {
        const lfo = A.createOscillator(), dep = A.createGain();
        lfo.frequency.value = 0.07 + Math.random() * 0.2; dep.gain.value = ms / 1000 * 0.6;
        lfo.connect(dep); dep.connect(d.delayTime); lfo.start(); n.nodes.push(lfo, dep);
      }
      n.lines.push(line); n.nodes.push(d, fb, lp, pan);
    });
    // the feedback: each line into itself, or into the next around the ring
    n.lines.forEach((l, i) => l.fb.connect((p.ring ? n.lines[(i + 1) % k] : l).d));
    n.nodes.push(n.in, n.out);
    net = n;
    apply();
  }
  function apply() {
    if (!A || !net) return;
    const p = PROGRAMS[st.prog], t = A.currentTime;
    const speed = Math.pow(2, (st.dil - 0.5) * 2);           // ×½ to ×2
    net.lines.forEach(l => {
      l.d.delayTime.setTargetAtTime(Math.min(5.9, l.ms / 1000 / speed), t, 0.4);
      const loss = p.wash ? 0.74 : p.grains ? 0.55 : p.loop ? 0.995 : 0.97;
      const f = st.eclipse ? (p.loop ? 1 : 0.999) : st.orbit * loss / (p.ring && net.lines.length > 2 ? 1.05 : 1);
      l.fb.gain.setTargetAtTime(f, t, 0.08);
      l.lp.frequency.setTargetAtTime(st.eclipse ? 16000 : (p.wash ? 4200 : 5200), t, 0.1);
    });
    inGate.gain.setTargetAtTime(st.eclipse ? 0 : 1, t, 0.05);
    wet.gain.setTargetAtTime(Math.sin(st.mix * Math.PI / 2) * (p.wash ? 0.55 : 0.9), t, 0.05);
    dry.gain.setTargetAtTime(Math.cos(st.mix * Math.PI / 2) * 0.8, t, 0.05);
  }
  /** One phrase of the pad: a chord that swells and fades, then a rest for the sky to answer. */
  function phrase() {
    const t = A.currentTime, ch = CHORDS[chordIx++ % CHORDS.length], len = 2.2;
    ch.forEach((m, i) => [-6, 6].forEach(det => {
      const o = A.createOscillator(), f = A.createBiquadFilter(), v = A.createGain();
      o.type = 'sawtooth'; o.frequency.value = mtof(m + 12); o.detune.value = det + (Math.random() - 0.5) * 4;
      f.type = 'lowpass'; f.Q.value = 0.7;
      f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1900, t + len * 0.6); f.frequency.linearRampToValueAtTime(700, t + len + 1.2);
      v.gain.setValueAtTime(0, t + i * 0.06); v.gain.linearRampToValueAtTime(0.022, t + 0.6 + i * 0.06);
      v.gain.setTargetAtTime(0, t + len, 0.45);
      o.connect(f); f.connect(v); v.connect(padBus); o.start(t); o.stop(t + len + 3);
    }));
  }
  function setPlaying(on) {
    st.playing = on;
    const b = $('#sky-play'); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'STOP' : 'PLAY';
    clearInterval(phraseTimer);
    if (on) { phrase(); phraseTimer = setInterval(() => { if (!st.eclipse) phrase(); }, 5200); }
  }
  function clearMemory() {
    if (!A) return;
    const keep = st.eclipse; st.eclipse = false;
    net.lines.forEach(l => l.fb.gain.setValueAtTime(0, A.currentTime));
    net.out.gain.setTargetAtTime(0, A.currentTime, 0.02);
    setTimeout(() => { net.out.gain.setTargetAtTime(1, A.currentTime, 0.05); st.eclipse = keep; apply(); }, 250);
  }

  /* ---------- the sky ---------- */
  let W = 0, H = 0, R = 1;
  // the sky's centre and its widest orbit (the controls' rings go round it)
  const sky = () => { const cx = W * 0.5, cy = H * 0.44, rm = Math.min(W * 0.3, H * 0.3); return [cx, cy, rm]; };
  // the controls: a body on an arc (centre, radius, from, to: angles), its value 0..1
  const ctrls = [
    { key: 'orbit', label: 'ORBIT', color: '#8fd3ff', arc: () => { const [cx, cy, rm] = sky(); return [cx, cy, rm + 34, Math.PI * 0.72, Math.PI * 1.28]; } },
    { key: 'mix', label: 'MIX', color: '#ffb347', arc: () => { const [cx, cy, rm] = sky(); return [cx, cy, rm + 34, Math.PI * 0.28, -Math.PI * 0.28]; } },
    { key: 'dil', label: 'DILATION', color: '#d9d1ff', arc: () => { const [cx, cy, rm] = sky(); return [cx, cy, rm + 70, Math.PI * 0.66, Math.PI * 0.34]; } },
  ];
  const at = c => { const [x, y, r, a0, a1] = c.arc(), a = a0 + (a1 - a0) * st[c.key]; return [x + r * Math.cos(a), y + r * Math.sin(a)]; };
  function size() {
    R = Math.min(2, window.devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * R; cv.height = H * R;
  }
  const stars = Array.from({ length: 90 }, () => [Math.random(), Math.random(), Math.random()]);
  const buf = new Uint8Array(256);
  let lvl = 0;
  function frame(now) {
    g.setTransform(R, 0, 0, R, 0, 0);
    g.clearRect(0, 0, W, H);
    for (const [x, y, z] of stars) { g.fillStyle = `rgba(255,255,255,${0.15 + z * 0.35})`; g.fillRect(x * W, y * H, 1, 1); }
    if (an) { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); lvl += (m / 128 - lvl) * 0.15; }
    const [cx, cy, rMax] = sky(), p = PROGRAMS[st.prog], speed = Math.pow(2, (st.dil - 0.5) * 2);
    // the orbits: one per delay line, wider for a longer one; its planet goes round once a pass
    const maxMs = Math.max(...p.lines);
    p.lines.forEach((ms, i) => {
      const r = rMax * (0.32 + 0.68 * Math.sqrt(ms / maxMs)) * (p.lines.length > 1 ? 1 - i * 0.015 : 1);
      g.strokeStyle = st.eclipse ? '#ffb34755' : '#9aa0b540'; g.lineWidth = 1;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      const turn = st.eclipse ? 0 : now / 1000 * speed / (ms / 1000);
      const a = (turn + i / p.lines.length) * Math.PI * 2;
      g.fillStyle = st.eclipse ? '#ffb347' : '#cfd2dd';
      g.beginPath(); g.arc(cx + r * Math.cos(a), cy + r * Math.sin(a), 3.2, 0, Math.PI * 2); g.fill();
    });
    // the sun: what is playing in
    const sr = 9 + lvl * 26, grad = g.createRadialGradient(cx, cy, 0, cx, cy, sr * 2.4);
    grad.addColorStop(0, st.eclipse ? '#1c2234' : '#ffd27a'); grad.addColorStop(0.35, st.eclipse ? '#0d111d' : '#ffb34788'); grad.addColorStop(1, '#ffb34700');
    g.fillStyle = grad; g.beginPath(); g.arc(cx, cy, sr * 2.4, 0, Math.PI * 2); g.fill();
    if (st.eclipse) { g.strokeStyle = '#ffb347'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, 11, 0, Math.PI * 2); g.stroke(); }
    // the controls' orbits and bodies
    g.font = '500 11px Ubuntu, system-ui, sans-serif'; g.textAlign = 'center';
    for (const c of ctrls) {
      const [x, y, r, a0, a1] = c.arc();
      g.strokeStyle = '#1c2234'; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.arc(x, y, r, Math.min(a0, a1), Math.max(a0, a1)); g.stroke();
      const [bx, by] = at(c);
      g.fillStyle = c.color; g.beginPath(); g.arc(bx, by, c === drag ? 11 : 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9aa0b5'; g.fillText(`${c.label} ${Math.round(st[c.key] * 100)}`, bx, by + (c.key === 'dil' ? 26 : -18));
    }
    requestAnimationFrame(frame);
  }
  let drag = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => {
    const [px, py] = pos(e);
    let best = null, bd = 30;
    for (const c of ctrls) { const [bx, by] = at(c), d = Math.hypot(px - bx, py - by); if (d < bd) { bd = d; best = c; } }
    if (!best) return;
    drag = best; cv.setPointerCapture(e.pointerId); e.preventDefault();
    if (e.detail === 2) { st[best.key] = { orbit: 0.72, mix: 0.6, dil: 0.5 }[best.key]; apply(); }
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    const [px, py] = pos(e), [x, y, , a0, a1] = drag.arc();
    let a = Math.atan2(py - y, px - x);
    // the angle nearest the arc, as a fraction of it
    const span = a1 - a0, fr = v => (v - a0) / span;
    let best = 0, bd = Infinity;
    for (const k of [-2, -1, 0, 1, 2]) { const f = fr(a + k * Math.PI * 2), d = Math.abs(Math.min(1, Math.max(0, f)) - f); if (d < bd) { bd = d; best = f; } }
    st[drag.key] = Math.min(1, Math.max(0, best));
    apply();
  });
  const up = () => { drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  // the keyboard: the focused body moves with the arrows
  let focusIx = 0;
  cv.addEventListener('keydown', e => {
    const c = ctrls[focusIx];
    if (e.key === 'Tab' && !e.shiftKey && focusIx < 2) { focusIx++; e.preventDefault(); return; }
    const d = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[e.key];
    if (d) { st[c.key] = Math.min(1, Math.max(0, st[c.key] + d)); apply(); e.preventDefault(); }
  });

  /* ---------- the programs and the buttons ---------- */
  const dial = $('#sky-programs');
  PROGRAMS.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = p.name; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(i === st.prog));
    b.addEventListener('click', () => {
      st.prog = i; dial.querySelectorAll('button').forEach((x, k) => x.setAttribute('aria-checked', String(k === i)));
      $('#sky-word').textContent = p.word;
      if (A) build();
    });
    dial.appendChild(b);
  });
  $('#sky-word').textContent = PROGRAMS[0].word;
  $('#sky-play').addEventListener('click', () => { if (!audio()) return; A.resume(); setPlaying(!st.playing); });
  $('#sky-eclipse').addEventListener('click', e => {
    st.eclipse = !st.eclipse; e.currentTarget.setAttribute('aria-pressed', String(st.eclipse)); apply();
  });
  $('#sky-clear').addEventListener('click', clearMemory);
  // leaving the page's view stops the pad (the memory fades on its own)
  new IntersectionObserver(es => es.forEach(x => { if (!x.isIntersecting && st.playing) setPlaying(false); })).observe(cv);
  addEventListener('resize', size);
  size();
  requestAnimationFrame(frame);
})();
