/* About the author: the chapters' pictures, abstract and moving slowly.
   I   rows of coffee on red earth, under a tall knight of a shape (Roland of Bremen);
   II  Kandinsky's questionnaire at the Bauhaus: a triangle, a square, a circle, and their colours;
   III a spectrogram, as IRCAM taught to look at sound, and a wave across it;
   IV  bits on a grid, and a circle that closes;
   V   a double helix, read base by base.
   With Reduce Motion, each is drawn once and stays still. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (name, attrs, parent) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
  const C = n => `var(--${n})`;
  const scenes = [];
  const scene = (id, build) => { const s = document.getElementById(id); if (s) scenes.push({ s, tick: build(s), on: false }); };

  // I · fields: diagonal rows of coffee on red earth, moving like a slow tractor's view; a knight
  scene('art-fields', s => {
    el('rect', { x: 0, y: 0, width: 320, height: 240, fill: C('earth') }, s);
    const clip = el('clipPath', { id: 'fc' }, el('defs', {}, s));
    el('rect', { x: 0, y: 0, width: 320, height: 240 }, clip);
    const g = el('g', { 'clip-path': 'url(#fc)' }, s);
    const rows = Array.from({ length: 16 }, (_, i) => el('line', { x1: -200 + i * 40, y1: 260, x2: -40 + i * 40, y2: -20, stroke: C('green'), 'stroke-width': 9, 'stroke-dasharray': '10 8', 'stroke-linecap': 'round' }, g));
    el('circle', { cx: 262, cy: 52, r: 26, fill: C('yellow') }, s);
    el('rect', { x: 52, y: 56, width: 34, height: 150, fill: C('ink') }, s);           // the knight: a tall stone
    el('circle', { cx: 69, cy: 40, r: 17, fill: C('ink') }, s);
    el('polygon', { points: '86,96 122,104 86,150', fill: C('paper') }, s);            // his sword, a white wedge
    return t => rows.forEach(r => r.setAttribute('stroke-dashoffset', -t * 0.012));
  });

  // II · school: the three forms change places and colours, as the questionnaire asked
  scene('art-school', s => {
    el('rect', { x: 0, y: 0, width: 320, height: 240, fill: C('paper-2') }, s);
    const cols = [C('yellow'), C('red'), C('blue')];
    const shapes = [
      el('polygon', { points: '0,-46 40,24 -40,24' }, s),
      el('rect', { x: -36, y: -36, width: 72, height: 72 }, s),
      el('circle', { cx: 0, cy: 0, r: 38 }, s),
    ];
    for (let i = 0; i < 4; i++) el('line', { x1: 20, y1: 200 + i * 9, x2: 300, y2: 200 + i * 9, stroke: C('ink'), 'stroke-width': 1.2 }, s);
    const notes = [0, 1, 2, 3, 4, 5, 6].map(i => el('circle', { cx: 40 + i * 38, cy: 0, r: 4.5, fill: C('ink') }, s));
    return t => {
      const k = t / 1000;
      shapes.forEach((sh, i) => {
        const a = k * 0.25 + i * 2.094, x = 160 + Math.cos(a) * 78, y = 100 + Math.sin(a) * 52;
        sh.setAttribute('transform', `translate(${x} ${y}) rotate(${(k * 12 + i * 40) % 360})`);
        sh.setAttribute('fill', cols[(i + Math.floor(k / 4)) % 3]);
      });
      notes.forEach((n, i) => n.setAttribute('cy', 213.5 - Math.round(Math.sin(k * 1.2 + i * 0.9) * 3) * 4.5));
    };
  });

  // III · spectrum: columns of a spectrogram rising and falling, a sine crossing them
  scene('art-spectrum', s => {
    el('rect', { x: 0, y: 0, width: 320, height: 240, fill: C('ink') }, s);
    const bars = Array.from({ length: 24 }, (_, i) => el('rect', { x: 14 + i * 12.2, width: 8, y: 0, height: 0, fill: [C('orange'), C('yellow'), C('pink'), C('blue')][i % 4] }, s));
    const wave = el('path', { fill: 'none', stroke: C('paper'), 'stroke-width': 2.5 }, s);
    return t => {
      const k = t / 1000;
      bars.forEach((b, i) => {
        const h = 30 + 130 * Math.abs(Math.sin(k * 0.9 + i * 0.37) * Math.cos(k * 0.31 + i * 0.13)) * Math.exp(-i / 30);
        b.setAttribute('y', 220 - h); b.setAttribute('height', h);
      });
      let d = '';
      for (let x = 0; x <= 320; x += 4) d += `${x ? 'L' : 'M'}${x},${(110 + Math.sin(x / 22 - k * 2) * 28 * Math.sin(x / 320 * Math.PI)).toFixed(1)}`;
      wave.setAttribute('d', d);
    };
  });

  // IV · the circle closes: bits on a grid flicker; a ring draws itself shut, again and again
  scene('art-circle', s => {
    el('rect', { x: 0, y: 0, width: 320, height: 240, fill: C('paper-2') }, s);
    const cells = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 12; c++) cells.push(el('rect', { x: 16 + c * 24.5, y: 16 + r * 26, width: 16, height: 16, fill: C('ink'), opacity: 0.08 }, s));
    const ring = el('circle', { cx: 160, cy: 120, r: 74, fill: 'none', stroke: C('blue'), 'stroke-width': 16, 'stroke-dasharray': `${2 * Math.PI * 74}`, transform: 'rotate(-90 160 120)' }, s);
    const dot = el('circle', { cx: 160, cy: 46, r: 11, fill: C('orange') }, s);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let last = 0;
    return t => {
      const L = 2 * Math.PI * 74, p = (t / 6000) % 1, e = p < 0.8 ? p / 0.8 : 1;
      ring.setAttribute('stroke-dashoffset', L * (1 - e));
      const a = -Math.PI / 2 + e * Math.PI * 2;
      dot.setAttribute('cx', 160 + 74 * Math.cos(a)); dot.setAttribute('cy', 120 + 74 * Math.sin(a));
      if (t - last > 140) { last = t; for (let i = 0; i < 6; i++) cells[Math.floor(rnd() * cells.length)].setAttribute('opacity', rnd() < 0.5 ? 0.08 : 0.85); }
    };
  });

  // V · helix: two strands of circles turning, their rungs coloured by base
  scene('art-helix', s => {
    el('rect', { x: 0, y: 0, width: 320, height: 240, fill: C('paper-2') }, s);
    const base = [C('red'), C('blue'), C('yellow'), C('green')];
    const N = 22, rungs = [], a = [], b = [];
    for (let i = 0; i < N; i++) {
      rungs.push(el('line', { stroke: base[(i * 7) % 4], 'stroke-width': 5 }, s));
      a.push(el('circle', { r: 7, fill: C('ink') }, s));
      b.push(el('circle', { r: 7, fill: C('ink') }, s));
    }
    return t => {
      const k = t / 1000;
      for (let i = 0; i < N; i++) {
        const x = 18 + i * 13.5, ph = k * 1.1 + i * 0.5, y1 = 120 + Math.sin(ph) * 62, y2 = 120 - Math.sin(ph) * 62, front = Math.cos(ph) > 0;
        rungs[i].setAttribute('x1', x); rungs[i].setAttribute('x2', x); rungs[i].setAttribute('y1', y1); rungs[i].setAttribute('y2', y2);
        a[i].setAttribute('cx', x); a[i].setAttribute('cy', y1); a[i].setAttribute('r', front ? 8 : 5);
        b[i].setAttribute('cx', x); b[i].setAttribute('cy', y2); b[i].setAttribute('r', front ? 5 : 8);
      }
    };
  });

  // coda: a seed, and the three forms growing from it
  scene('art-coda', s => {
    const seedC = el('circle', { cx: 300, cy: 120, r: 8, fill: C('earth') }, s);
    const forms = [
      el('polygon', { points: '0,-40 36,24 -36,24', fill: C('yellow') }, s),
      el('rect', { x: -30, y: -30, width: 60, height: 60, fill: C('red') }, s),
      el('circle', { r: 32, fill: C('blue') }, s),
    ];
    el('line', { x1: 40, y1: 152, x2: 560, y2: 152, stroke: C('ink'), 'stroke-width': 3 }, s);
    return t => {
      const k = (t / 1000) % 9, g = Math.min(1, k / 3);
      forms.forEach((f, i) => {
        const x = 300 + (i - 1) * 150 * g, y = 108 - 30 * Math.sin(Math.min(1, Math.max(0, k / 3 - i * 0.15)) * Math.PI / 2) * g, sc = 0.2 + 0.8 * g;
        f.setAttribute('transform', `translate(${x} ${y + 10}) scale(${sc}) rotate(${(t / 60 + i * 30) % 360 * (i === 1 ? 0.2 : 0)})`);
      });
      seedC.setAttribute('r', 8 * (1 - g) + 3);
    };
  });

  // only what is on screen moves
  const io = new IntersectionObserver(es => es.forEach(e => { const sc = scenes.find(x => x.s === e.target); if (sc) sc.on = e.isIntersecting; }), { rootMargin: '80px' });
  scenes.forEach(sc => { sc.tick(4000); io.observe(sc.s); });
  if (still) return;
  const loop = t => { for (const sc of scenes) if (sc.on) sc.tick(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();
