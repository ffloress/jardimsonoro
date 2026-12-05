/* Harmonices Looper page: the primes strip, the sound samples, and the touchable sky. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);

  /* ── 1. Echoes that almost never meet: 2, 3, 5, 7 s over 210 s */
  const strip = $('#strip');
  if (strip) {
    const NS = 'http://www.w3.org/2000/svg', W = 1000, T = 210, L = 44;
    const rows = [[2, '#8fd3ff'], [3, '#b29cff'], [5, '#ecd696'], [7, '#ffb347']];
    const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); strip.appendChild(e); return e; };
    rows.forEach(([p, c], i) => {
      const y = 22 + i * 33;
      const t = el('text', { x: 0, y: y + 4, fill: '#9aa0b5', 'font-size': 13, 'font-family': 'Ubuntu, sans-serif' }); t.textContent = p + ' s';
      el('line', { x1: L, x2: W, y1: y, y2: y, stroke: '#1c2234' });
      for (let s = 0; s <= T; s += p) el('circle', { cx: L + (W - L) * s / T, cy: y, r: s % 210 === 0 ? 5 : 3, fill: c, 'fill-opacity': s % 210 === 0 ? 1 : .8 });
    });
    el('line', { x1: W - 1, x2: W - 1, y1: 6, y2: 140, stroke: '#e8e5dc', 'stroke-dasharray': '3 4' });
    el('line', { x1: L, x2: L, y1: 6, y2: 140, stroke: '#e8e5dc', 'stroke-dasharray': '3 4' });
    const t0 = el('text', { x: L + 6, y: 146, fill: '#e8e5dc', 'font-size': 12, 'font-family': 'Ubuntu, sans-serif' }); t0.textContent = 'together';
    const t1 = el('text', { x: W - 6, y: 146, fill: '#e8e5dc', 'font-size': 12, 'text-anchor': 'end', 'font-family': 'Ubuntu, sans-serif' }); t1.textContent = 'together again, 210 s later';
  }

  /* ── 2. Samples: one audio element, waveforms from precomputed peaks */
  const player = $('#player');
  const tracks = [...document.querySelectorAll('.track')];
  let peaks = {}, current = null;

  function draw(track) {
    const w = $('.wave', track), p = peaks[track.dataset.key];
    w.replaceChildren();
    const n = 120;
    for (let i = 0; i < n; i++) {
      const b = document.createElement('i');
      const v = p ? p[i] : (i % 9 < 3 ? 0.6 : 0.15);
      b.style.height = Math.max(6, Math.round(v * 100)) + '%';
      w.appendChild(b);
    }
  }
  function paint(track, frac) {
    const w = $('.wave', track), bars = w.children, k = Math.round(frac * bars.length);
    for (let i = 0; i < bars.length; i++) bars[i].classList.toggle('p', i < k);
    w.setAttribute('aria-valuenow', Math.round(frac * 100));
  }
  function stop() {
    if (!current) return;
    player.pause();
    current.classList.remove('on');
    $('.play', current).setAttribute('aria-pressed', 'false');
    current = null;
  }
  function play(track) {
    if (current === track) { stop(); return; }
    stop();
    current = track;
    player.src = track.dataset.src;
    player.play().catch(() => stop());
    track.classList.add('on');
    $('.play', track).setAttribute('aria-pressed', 'true');
  }
  player.addEventListener('timeupdate', () => { if (current && player.duration) paint(current, player.currentTime / player.duration); });
  player.addEventListener('ended', () => {
    const t = current; stop(); if (t) paint(t, 0);
    const next = tracks[tracks.indexOf(t) + 1]; if (next && t.dataset.key === 'dry') play(next);
  });
  tracks.forEach(t => {
    draw(t);
    $('.play', t).addEventListener('click', () => play(t));
    const w = $('.wave', t);
    const seek = f => {
      if (current !== t) play(t);
      const go = () => { player.currentTime = f * player.duration; };
      player.duration ? go() : player.addEventListener('loadedmetadata', go, { once: true });
    };
    const at = e => { const r = w.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
    w.addEventListener('pointerdown', e => {
      seek(at(e));
      const mv = ev => seek(at(ev));
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
    w.addEventListener('keydown', e => {
      if (current !== t || !player.duration) return;
      const d = { ArrowRight: 5, ArrowLeft: -5 }[e.key];
      if (d) { player.currentTime = Math.max(0, Math.min(player.duration, player.currentTime + d)); e.preventDefault(); }
    });
  });
  fetch('audio/peaks.json').then(r => r.json()).then(j => { peaks = j; tracks.forEach(draw); }).catch(() => {});

  /* ── 3. The touchable sky: positions are in the app's own 1180 × 790 view units */
  const VW = 1180, VH = 790;
  const BODIES = [
    ['IN', 60, 318, 'Matter', 'A green planet. Input level: how much reaches the sun. Its atmosphere glows green when there is enough, red when there is too much.'],
    ['DILATION', 120, 395, 'Matter', 'A planet whose moon turns at the speed of time. The speed of time itself, from ×½ to ×2: echoes, pitch and grains slow down or speed up together.'],
    ['DRIFT', 226, 372, 'Matter', 'A comet whose tail grows. Moves the lines across the stereo field on slow, chaotic tides. In Stardust it moves the grains; in Kepler it chooses the octave.'],
    ['SCATTER', 285, 393, 'Matter', 'A nebula that spreads. Lets the lines bleed into one another: it scatters the grains in Stardust, and adds a small shimmering plate reverb in the Pulsars.'],
    ['FLARE', 217, 516, 'Matter', 'A star throwing spikes. Odd harmonics, burning inside the loop. A little warms things; a lot sets them alight.'],
    ['ORBIT', 880, 197, 'Gravity', 'A ringed planet. How much of the memory survives each pass. Below ×1.000 the orbit decays, at ×1.000 it holds forever, above it things begin to grow. A soft limiter catches them.'],
    ['TIDE', 958, 318, 'Gravity', 'A moon lit from one side. Below the middle (ebb) each new sound washes the old away and lets it return; above it (flow) a compressor lifts the quiet and settles the loud.'],
    ['MIX', 1011, 318, 'Gravity', 'A moon that fills. Memory against the present moment. Full moon, all memory.'],
    ['PARALLAX', 1065, 318, 'Gravity', 'A double star drawing apart. Stereo width, from a single point to wider than your speakers.'],
    ['OUT', 1113, 232, 'Gravity', 'A green planet. Output level.'],
    ['REC', 590, 633, 'Phenomenon', 'A red giant, glowing while it listens. Press to record; in the Pulsars press again to close the loop. Its two moons, L and R, choose which side of the sky receives new sound.'],
    ['RETROGRADE', 165, 633, 'Phenomenon', 'Tap: the tape turns around. Everything plays backwards, including whatever you play next.'],
    ['ECLIPSE', 290, 633, 'Phenomenon', 'Tap: freezes the memory, bit for bit. Nothing is written while it is on; play over it freely.'],
    ['ERODE', 415, 633, 'Phenomenon', 'Hold to wear away what is currently playing. Release to stop. Geology, in your hands.'],
    ['REDSHIFT', 765, 633, 'Phenomenon', 'Tap: half speed, an octave down, with a lovely rough edge.'],
    ['DUST', 889, 633, 'Phenomenon', 'Tap: sample-and-hold conversion. Grainy, aliased, slightly radioactive.'],
    ['BIG CRUNCH', 1015, 633, 'Phenomenon', 'Hold for just under a second to collapse the entire memory into silence. There is no undo. There never is, with a Big Crunch.'],
    ['THE DIAL', 590, 317, 'Programs', 'The orrery in the middle. The outer ring is the whole memory; each orbit is a delay line and its planet is the write head. Around it, the twenty-one programs wait as stars: tap one, or sweep along the curve.'],
    ['THE HORIZON', 590, 742, 'Settings', 'Six small constellations along the bottom, one star lit in each: prime set, low cut, high cut, pulsar period, horizon and input mode. Tap the star you want.'],
  ];
  const hot = $('#hot'), chips = $('#chips'), detail = $('#detail');
  const hotBtns = [], chipBtns = [];
  function show(i) {
    const [name, , , kind, text] = BODIES[i];
    detail.replaceChildren();
    const h = document.createElement('h3'); h.textContent = name;
    const s = document.createElement('small'); s.textContent = kind; h.appendChild(s);
    const p = document.createElement('p'); p.textContent = text;
    detail.append(h, p);
    hotBtns.forEach((b, j) => b.classList.toggle('on', j === i));
    chipBtns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
  }
  BODIES.forEach(([name, x, y], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', name);
    b.style.left = (x / VW * 100) + '%'; b.style.top = (y / VH * 100) + '%';
    if (name === 'THE DIAL') { b.style.width = '33%'; b.style.borderRadius = '50%'; }
    if (name === 'THE HORIZON') { b.style.width = '90%'; b.style.aspectRatio = '9'; b.style.borderRadius = '40px'; }
    b.addEventListener('click', () => show(i));
    hot.appendChild(b); hotBtns.push(b);
    const li = document.createElement('li'), c = document.createElement('button');
    c.type = 'button'; c.textContent = name; c.setAttribute('aria-pressed', 'false');
    c.addEventListener('click', () => show(i));
    li.appendChild(c); chips.appendChild(li); chipBtns.push(c);
  });
})();
