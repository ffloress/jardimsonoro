/* Harmonices Looper: the app's screen drawn as a galaxy, in the browser. Its controls move as the
   app's do (bodies dragged along their orbits, phenomena pressed, settings chosen) but nothing here
   processes sound: the only sound is a slow pad, a backdrop, played when asked.
   Drawn in the app's own coordinates (1600 × 1112, the iPad screenshot) and scaled to the page.
   With Reduce Motion the sky stands still; the controls still move when touched. */
(() => {
  const cv = document.getElementById('galaxy');
  if (!cv) return;
  const g = cv.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W0 = 1600, H0 = 1112, CX = 800, CY = 457, D = Math.PI / 180;
  const C = {
    ring: '#262b3c', ringHi: '#3a4058', text: '#e8e5dc', label: '#c9ccd8', dim: '#8d93a8', faint: '#4a5068',
    amber: '#ffb347', gold: '#f0a63a', cyan: '#8fd3ff', blue: '#6aa6e0', green: '#4fc27a', lilac: '#a58cff',
    red: '#ff4646', planet: '#aeb2c2', white: '#f4f2ea', rose: '#d9909f', disk: '#0b0d16',
  };
  const FONT = '"Ubuntu", system-ui, sans-serif', MONO = '"Ubuntu Mono", ui-monospace, monospace';

  /* ---------- a seeded sky ---------- */
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const STARS = Array.from({ length: 240 }, () => ({ x: rnd() * W0, y: rnd() * H0, r: 0.4 + rnd() * 1.1, a: 0.15 + rnd() * 0.5, p: rnd() * 6.3, s: 0.3 + rnd() * 1.2 }));
  const CORE = Array.from({ length: 150 }, () => { const rr = 30 + Math.pow(rnd(), 0.7) * 190; return { r: rr, a: rnd() * 6.283, z: 0.3 + rnd() * 0.9, al: 0.12 + rnd() * 0.5, w: 0.6 + rnd() * 0.8 }; });

  /* ---------- the dial of programs ---------- */
  // each group: its name's place on the dial (degrees, 0 to the right, clockwise), its bodies
  // (angle, size; stars on the right) and the delay times its first variant reads (seconds)
  const GROUPS = [
    { name: 'Stardust', at: -84, star: false, bodies: [[-97, 6], [-83, 8], [-69, 9]], t: [0.05, 0.13, 0.31] },
    { name: 'Nebula', at: -128, star: false, bodies: [[-144, 4.5], [-131, 7], [-117, 9]], t: [0.21, 0.49, 0.91] },
    { name: 'Trapezium', at: 180, star: false, bodies: [[-165, 9], [-178.7, 7], [167.6, 5]], t: [0.89, 1.3, 1.75, 2.39] },
    { name: 'Binary', at: 134, star: false, bodies: [[120, 6], [133.8, 7], [147.4, 9]], t: [2.13, 2.63] },
    { name: 'Pulsar', at: -57, star: true, bodies: [[-49, 6]], t: [4.8] },
    { name: 'Resonance', at: -28, star: true, bodies: [[-35.5, 6], [-21.7, 6]], t: [0.31, 0.47] },
    { name: 'Roche', at: 2, star: true, bodies: [[-8.3, 6], [5.6, 6]], t: [0.61, 0.97] },
    { name: 'Supernova', at: 40, star: true, bodies: [[19, 6], [32.7, 6]], t: [1.51, 3.07] },
    { name: 'Kepler', at: 60, star: true, bodies: [[46.4, 6], [59.8, 6]], t: [2.71, 3.31] },
  ];
  const ROMAN = ['I', 'II', 'III'];
  const VAR = [1, 0.79, 0.61];
  const R_BODY = 299, R_ARC = 318, R_NAME = 337;

  /* ---------- the controls on orbits ---------- */
  const ORBITS = [414, 485, 556, 628, 700];
  const LEFT = [152, 208], RIGHT = [-28, 28];
  const CTRLS = [
    { key: 'IN', r: 700, ang: 180, side: LEFT, icon: 'green', lab: [0, 44] },
    { key: 'DILATION', r: 628, ang: 170.7, side: LEFT, icon: 'lilac', lab: [-8, -42] },
    { key: 'DRIFT', r: 485, ang: 171.6, side: LEFT, icon: 'comet', fill: C.blue, lab: [-6, -42] },
    { key: 'SCATTER', r: 414, ang: 166, side: LEFT, icon: 'cluster', fill: C.blue, lab: [10, 44] },
    { key: 'FLARE', r: 556, ang: 152, side: LEFT, icon: 'sun', lab: [20, 40] },
    { key: 'ORBIT', r: 414, ang: -22.5, side: RIGHT, icon: 'saturn', fill: C.amber, lab: [16, 42] },
    { key: 'TIDE', r: 485, ang: 0, side: RIGHT, icon: 'newmoon', lab: [0, -42] },
    { key: 'MIX', r: 556, ang: 0, side: RIGHT, icon: 'halfmoon', fill: C.blue, lab: [0, 44] },
    { key: 'PARALLAX', r: 628, ang: 0, side: RIGHT, icon: 'pair', lab: [0, -42] },
    { key: 'OUT', r: 700, ang: -9.4, side: RIGHT, icon: 'green', lab: [8, 44] },
  ];
  CTRLS.forEach(c => { c.def = c.ang; c.shown = c.ang; });

  /* ---------- the row of phenomena, REC between them ---------- */
  const PH = [
    { key: 'RETROGRADE', x: 240, icon: 'retro', col: C.blue },
    { key: 'ECLIPSE', x: 404, icon: 'eclipse', col: C.planet },
    { key: 'ERODE', x: 568, icon: 'erode', col: C.rose },
    { key: 'REDSHIFT', x: 1030, icon: 'redshift', col: C.red },
    { key: 'DUST', x: 1195, icon: 'dust', col: C.planet },
    { key: 'BIG CRUNCH', x: 1360, icon: 'crunch', col: C.lilac },
  ];
  PH.forEach(p => { p.on = false; p.k = 0; });
  const ROW = 870;
  const rec = { on: false, L: true, R: true, k: 0 };

  /* ---------- the settings along the bottom ---------- */
  const SET = [
    { name: 'PRIMES', xs: [72, 135], ys: [1014, 1016], v: ['I', 'II'], sel: 0, col: C.cyan },
    { name: 'LOW CUT · Hz', xs: [249, 312, 375, 438], ys: [1015, 1017, 1012, 1009], v: ['OFF', '266', '462', '786'], sel: 0, col: C.green },
    { name: 'HIGH CUT · Hz', xs: [553, 616, 679, 742], ys: [1021, 1019, 1023, 1020], v: ['OFF', '622', '1.2k', '5.2k'], sel: 0, col: C.green },
    { name: 'PERIOD · pulsars only', xs: [856, 919, 982, 1045, 1109], ys: [1021, 1021, 1011, 1021, 1019], v: ['FREE', '1', '2', '4', '8'], sel: 0, col: C.planet, pulsar: true },
    { name: 'HORIZON · dB', xs: [1223, 1286, 1350], ys: [1014, 1018, 1013], v: ['OPEN', '−48', '−68'], sel: 2, col: C.lilac },
    { name: 'INPUT', xs: [1463, 1527], ys: [1014, 1014], v: ['STEREO', 'MONO'], sel: 0, col: C.cyan },
  ];
  SET.forEach(s => { s.pos = s.sel; });

  const st = { group: 3, variant: 0, crunch: -1, time: 0, phase: 0 };

  /* ---------- drawing helpers ---------- */
  const P = (r, a) => [CX + r * Math.cos(a * D), CY + r * Math.sin(a * D)];
  const circle = (x, y, r, fill, stroke, w = 1) => {
    g.beginPath(); g.arc(x, y, r, 0, 6.2832);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
  };
  const arc = (r, a0, a1, col, w = 1.2, x = CX, y = CY) => {
    g.beginPath(); g.arc(x, y, r, Math.min(a0, a1) * D, Math.max(a0, a1) * D);
    g.strokeStyle = col; g.lineWidth = w; g.stroke();
  };
  const glow = (x, y, r, col, a = 0.5) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, hexA(col, a)); gr.addColorStop(1, hexA(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
  };
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }
  const text = (s, x, y, size, col, align = 'center', weight = 400, font = FONT) => {
    g.font = `${weight} ${size}px ${font}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle';
    g.fillText(s, x, y);
  };
  // a word spaced out by hand (canvas letter-spacing is not everywhere)
  function spaced(s, x, y, size, col, gap, weight = 300) {
    g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (const ch of s) { g.fillText(ch, x, y); x += g.measureText(ch).width + gap; }
  }
  // a name along the dial: upright on the upper half and the right, turned on the lower left
  function arcText(s, at, r, size, col) {
    g.font = `400 ${size}px ${FONT}`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
    const gap = size * 0.24;
    const ws = [...s].map(ch => g.measureText(ch).width + gap);
    const total = ws.reduce((a, b) => a + b, 0) - gap;
    const down = at > 15 && at < 165;
    let a = at * D + (down ? 1 : -1) * total / 2 / r;
    [...s].forEach((ch, i) => {
      const half = (ws[i] - gap) / 2 / r;
      a += down ? -half : half;
      g.save(); g.translate(CX + r * Math.cos(a), CY + r * Math.sin(a)); g.rotate(a + (down ? -Math.PI / 2 : Math.PI / 2));
      g.fillText(ch, 0, 0); g.restore();
      a += (down ? -1 : 1) * (half + gap / r);
    });
  }
  function sparkle(x, y, r, col, a = 1) {
    g.save(); g.globalAlpha *= a; g.fillStyle = col; g.beginPath();
    for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4, rr = i % 2 ? r * 0.22 : r; g.lineTo(x + rr * Math.cos(ang - Math.PI / 2), y + rr * Math.sin(ang - Math.PI / 2)); }
    g.closePath(); g.fill(); g.restore();
  }

  /* ---------- icons (drawn at x, y; t the time; k how far a phenomenon is on) ---------- */
  function icon(name, x, y, t, k) {
    switch (name) {
      case 'green':
        glow(x, y, 22, C.green, 0.35);
        circle(x, y, 13, C.green); circle(x - 3, y - 4, 5, hexA('#ffffff', 0.18));
        break;
      case 'lilac': {
        circle(x, y, 9, C.lilac);
        const a = t * 0.9; circle(x + 20 * Math.cos(a), y + 6 * Math.sin(a), 3, C.white);
        circle(x, y, 20, null, hexA(C.lilac, 0.35), 1);
        break;
      }
      case 'comet': {
        const gr = g.createLinearGradient(x, y - 14, x, y + 26);
        gr.addColorStop(0, C.white); gr.addColorStop(1, hexA(C.blue, 0));
        g.fillStyle = gr; g.beginPath(); g.moveTo(x - 5, y - 6); g.quadraticCurveTo(x, y + 26, x + 5, y - 6); g.fill();
        circle(x, y - 7, 6, C.white); circle(x, y - 7, 9, null, hexA(C.cyan, 0.5), 1);
        break;
      }
      case 'cluster':
        glow(x, y, 16, C.cyan, 0.5);
        for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 0.4; circle(x + 7 * Math.cos(a), y + 6 * Math.sin(a), 2.2 + (i % 3), hexA(C.cyan, 0.75)); }
        break;
      case 'sun':
        glow(x, y, 18, C.amber, 0.45);
        circle(x, y, 7, C.amber);
        g.strokeStyle = C.amber; g.lineWidth = 1.6;
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + t * 0.2; g.beginPath(); g.moveTo(x + 10 * Math.cos(a), y + 10 * Math.sin(a)); g.lineTo(x + 13 * Math.cos(a), y + 13 * Math.sin(a)); g.stroke(); }
        break;
      case 'saturn':
        g.save(); g.translate(x, y); g.rotate(-0.12);
        g.strokeStyle = C.amber; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 22, 7, 0, Math.PI, 0); g.stroke();
        circle(0, 0, 10, C.amber);
        g.beginPath(); g.ellipse(0, 0, 22, 7, 0, 0, Math.PI); g.stroke();
        g.restore();
        break;
      case 'newmoon':
        circle(x, y, 14, '#1a1c2a', hexA(C.planet, 0.6), 1.2);
        break;
      case 'halfmoon':
        circle(x, y, 14, C.white);
        g.fillStyle = C.blue; g.beginPath(); g.arc(x, y, 14, -Math.PI / 2, Math.PI / 2); g.fill();
        break;
      case 'pair': {
        const s = 2 * Math.sin(t * 0.8);
        g.strokeStyle = C.cyan; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 11 - s, y); g.lineTo(x + 11 + s, y); g.stroke();
        circle(x - 12 - s, y, 5, C.cyan); circle(x + 12 + s, y, 4, C.cyan);
        break;
      }
      case 'retro': {
        circle(x, y, 9, '#8aa4c8');
        const a = -t * (0.6 + 2.4 * k);
        g.strokeStyle = hexA(C.blue, 0.7); g.lineWidth = 2; g.beginPath(); g.arc(x, y, 20, a, a + 1.4); g.stroke();
        circle(x + 20 * Math.cos(a), y + 20 * Math.sin(a), 3.5, C.cyan);
        break;
      }
      case 'eclipse': {
        circle(x, y, 15, '#c9ccd6');
        const off = 8 - 16 * k;
        circle(x + off, y - 5 + 5 * k, 13, C.disk);
        break;
      }
      case 'erode': {
        g.strokeStyle = C.rose; g.lineWidth = 1.6; g.beginPath();
        for (let i = 0; i <= 9; i++) {
          const a = i / 9 * 6.2832, j = 1 + (k ? 0.12 * Math.sin(t * 6 + i * 2.1) : 0);
          const rr = (15 + [3, -2, 2, -3, 1, -1, 3, -2, 1, 3][i]) * j;
          g.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a));
        }
        g.closePath(); g.stroke();
        circle(x - 2, y + 1, 2.5, C.rose); circle(x + 5, y - 4, 1.8, C.rose);
        break;
      }
      case 'redshift':
        for (let i = 0; i < 4; i++) {
          const rr = 5 + i * 5 + (k ? ((t * 10) % 5) : 0);
          circle(x, y, rr, null, hexA(C.red, 0.9 - i * 0.18), 1.6);
        }
        circle(x, y, 3.5, C.rose);
        break;
      case 'dust':
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4 + t * (0.15 + k * 0.9), rr = 4 + (i * 7) % 15;
          circle(x + rr * Math.cos(a), y + rr * Math.sin(a) * 0.8, 1.2 + (i % 3) * 0.6, hexA(C.planet, 0.8));
        }
        break;
      case 'crunch': {
        const s = 1 - 0.5 * k;
        g.save(); g.translate(x, y); g.scale(s, s);
        g.strokeStyle = C.lilac; g.lineWidth = 2;
        g.beginPath(); g.ellipse(0, 0, 24, 8, -0.1, 0, 6.2832); g.stroke();
        circle(0, 0, 11, C.disk, C.lilac, 2);
        g.restore();
        break;
      }
    }
  }

  /* ---------- the frame ---------- */
  function frame(dt) {
    const dil = Math.pow(2, (ctrlVal('DILATION') - 0.5) * 2);           // ×½ … ×2
    const frozen = PH[1].on, backwards = PH[0].on;
    if (!frozen) st.phase += dt * dil * (backwards ? -1 : 1);
    st.time += dt;
    const t = st.time, ph = st.phase;
    PH.forEach(p => { p.k += ((p.on ? 1 : 0) - p.k) * Math.min(1, dt * 7); });
    rec.k += ((rec.on ? 1 : 0) - rec.k) * Math.min(1, dt * 7);
    CTRLS.forEach(c => { c.shown += (c.ang - c.shown) * Math.min(1, dt * 14); });
    SET.forEach(s => { s.pos += (s.sel - s.pos) * Math.min(1, dt * 10); });
    let crunch = 1;
    if (st.crunch >= 0) {
      const u = (t - st.crunch) / 1.6;
      if (u >= 1) { st.crunch = -1; PH[5].on = false; } else crunch = 1 - Math.sin(u * Math.PI) * 0.92;
    }

    g.clearRect(0, 0, W0, H0);
    // the sky behind
    for (const s of STARS) { g.globalAlpha = s.a * (still ? 0.8 : 0.65 + 0.35 * Math.sin(t * s.s + s.p)); circle(s.x, s.y, s.r, '#ffffff'); }
    g.globalAlpha = 1;

    // the name and the presets
    circle(64, 73, 13, null, C.dim, 1.3);
    g.save(); g.translate(64, 73); g.rotate(-0.25); g.strokeStyle = C.amber; g.lineWidth = 1.4; g.beginPath(); g.ellipse(0, 0, 20, 6, 0, 0, 6.2832); g.stroke(); g.restore();
    circle(64, 73, 3, C.white);
    spaced('HARMONICES', 94, 74, 23, C.text, 6.2);
    [315, 331, 347, 363, 378].forEach((x, i) => circle(x, 73, 3.6, i ? '#2c3144' : '#4a5068'));

    // the program and the times it reads
    const G = GROUPS[st.group], f = VAR[st.variant];
    text(`${G.name} · ${ROMAN[st.variant]}`, CX, 62, 21, C.text);
    text(G.t.map(v => (v * f).toFixed(2) + 's').join('  '), CX, 88, 16, C.dim, 'center', 400, MONO);

    // the side orbits, their ends, the values along them
    for (const r of ORBITS) {
      for (const [a0, a1] of [LEFT, RIGHT]) {
        arc(r, a0, a1, C.ring, 1.2);
        for (const a of [a0, a1]) { const [x, y] = P(r, a); circle(x, y, 2, C.faint); }
      }
    }
    for (const c of CTRLS) {
      if (!c.fill) continue;
      const end = c.side === LEFT ? LEFT[0] : RIGHT[1];
      g.save(); g.shadowColor = c.fill; g.shadowBlur = 6; arc(c.r, c.shown, end, hexA(c.fill, 0.9), 2.2); g.restore();
    }

    // the galaxy at the middle: the memory's ring, the read heads turning, the core
    circle(CX, CY, 228, null, '#2d3246', 1.5);
    const heads = G.t.map(v => v * f);
    heads.forEach((v, i) => {
      const a = -90 + ((ph / (v * 2.2)) % 1) * 360;
      const col = i % 2 ? C.cyan : C.amber;
      const gr = g.createConicGradient ? g.createConicGradient((a - 40) * D, CX, CY) : null;
      if (gr) { gr.addColorStop(0, hexA(col, 0)); gr.addColorStop(40 / 360, hexA(col, 0.7)); gr.addColorStop(40.01 / 360, hexA(col, 0)); }
      g.beginPath(); g.arc(CX, CY, 228, (a - 40) * D, a * D); g.strokeStyle = gr || hexA(col, 0.5); g.lineWidth = 2; g.stroke();
      const [x0, y0] = P(220, a), [x1, y1] = P(236, a);
      g.strokeStyle = hexA(col, 0.9); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    });
    { const [x0, y0] = P(218, -90), [x1, y1] = P(238, -90); g.strokeStyle = C.label; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    // the stars of the core, turning (BIG CRUNCH draws them in and lets them out)
    const spin = ph * 0.06;
    for (const s of CORE) {
      const a = s.a + spin * s.z * (120 / s.r), rr = s.r * crunch;
      g.globalAlpha = s.al; circle(CX + rr * Math.cos(a), CY + rr * Math.sin(a), s.w, '#dfe6ff');
    }
    g.globalAlpha = 1;
    circle(CX, CY, 95, null, '#3a3020', 1.2); circle(CX, CY, 88, null, '#211f22', 1);
    {
      const a = -90 + ph * 22;
      g.beginPath(); g.arc(CX, CY, 95, (a - 50) * D, a * D);
      const [ax, ay] = P(95, a - 50), [bx, by] = P(95, a);
      const lg = g.createLinearGradient(ax, ay, bx, by); lg.addColorStop(0, hexA(C.cyan, 0)); lg.addColorStop(1, hexA(C.cyan, 0.8));
      g.strokeStyle = lg; g.lineWidth = 2; g.stroke();
      glow(bx, by, 14, C.amber, 0.6); circle(bx, by, 6, C.gold); circle(bx, by + 2, 3, C.white);
    }
    glow(CX, CY, 34, C.amber, 0.35); circle(CX, CY, 11, '#d48a2c');
    { const a = ph * 1.4; circle(CX + 38 * Math.cos(a), CY + 28 * Math.sin(a), 2, C.white); }
    circle(CX - 18, CY - 26, 1.6, C.white);

    // the dial: each group's bodies, its arc and its name
    GROUPS.forEach((gr, gi) => {
      const angs = gr.bodies.map(b => b[0]);
      const lo = Math.min(...angs), hi = Math.max(...angs);
      // (Trapezium straddles 180°: its arc is drawn through it)
      if (gr.name === 'Trapezium') { arc(R_ARC, 152, 208, C.ringHi, 1.2); }
      else arc(R_ARC, lo - 7, hi + 7, C.ringHi, 1.2);
      arcText(gr.name.toUpperCase(), gr.at, R_NAME, 15, gi === st.group ? C.text : C.label);
      gr.bodies.forEach(([a, s], bi) => {
        const [x, y] = P(R_BODY, a), on = gi === st.group && bi === st.variant;
        if (on) {
          glow(x, y, 24, C.amber, 0.25); circle(x, y, 17, '#0d0f18', C.amber, 1.4); circle(x, y, 5.5, C.white);
        } else if (gr.star) sparkle(x, y, 9, '#c7cbe0', 0.85);
        else circle(x, y, s, C.planet);
      });
    });

    // the controls
    for (const c of CTRLS) {
      const [x, y] = P(c.r, c.shown);
      circle(x, y, 30, C.disk, '#262b3c', 1.2);
      icon(c.icon, x, y, t, 0);
      text(c.key, x + c.lab[0], y + c.lab[1], 15, C.label);
    }

    // phenomena and REC
    for (const p of PH) {
      if (p.k > 0.01) glow(p.x, ROW, 54, p.col, 0.28 * p.k);
      circle(p.x, ROW, 36, C.disk, p.k > 0.5 ? hexA(p.col, 0.8) : '#262b3c', 1.2 + p.k);
      icon(p.icon, p.x, ROW, t, p.k);
      text(p.key, p.x, ROW + 50, 15, p.on ? C.text : C.label);
    }
    const pulse = rec.on ? 0.75 + 0.25 * Math.sin(t * 4) : 0.55;
    glow(800, ROW + 6, 70, C.red, 0.35 * pulse + 0.25 * rec.k);
    circle(800, ROW + 6, 44, '#2a0e12', hexA(C.red, 0.9), 2);
    g.save(); g.setLineDash([3, 4]); g.lineDashOffset = -t * 8 * rec.k; circle(800, ROW + 6, 36, null, hexA('#ff9a9a', 0.7), 1.2); g.restore();
    circle(800, ROW - 2, 10, rec.on ? '#ff6a6a' : C.red);
    text('REC', 800, ROW + 24, 15, C.white, 'center', 500);
    for (const [x, l, on] of [[722, 'L', rec.L], [878, 'R', rec.R]]) {
      circle(x, ROW + 9, 20, on ? C.amber : '#3b2c14', on ? null : hexA(C.amber, 0.6), 1.2);
      text(l, x, ROW + 10, 15, on ? '#2b1d08' : C.amber, 'center', 500);
    }

    // the settings
    const pulsar = GROUPS[st.group].name === 'Pulsar';
    for (const s of SET) {
      const dimmed = s.pulsar && !pulsar;
      g.globalAlpha = dimmed ? 0.55 : 1;
      text(s.name, s.xs[0] - 23, 976, 14, dimmed ? C.dim : C.label, 'left');
      for (let i = 0; i + 1 < s.xs.length; i++) {
        const dx = s.xs[i + 1] - s.xs[i], dy = s.ys[i + 1] - s.ys[i], L = Math.hypot(dx, dy);
        g.strokeStyle = '#3a4058'; g.lineWidth = 1.2; g.beginPath();
        g.moveTo(s.xs[i] + dx / L * 9, s.ys[i] + dy / L * 9); g.lineTo(s.xs[i + 1] - dx / L * 9, s.ys[i + 1] - dy / L * 9); g.stroke();
      }
      s.xs.forEach((x, i) => {
        circle(x, s.ys[i], 4, '#6d7388');
        text(s.v[i], x, 1052, 15, i === s.sel ? C.text : C.dim);
      });
      // the chosen one: a star in the setting's colour, gliding between the dots
      const i0 = Math.floor(s.pos), i1 = Math.min(s.xs.length - 1, i0 + 1), u = s.pos - i0;
      const x = s.xs[i0] + (s.xs[i1] - s.xs[i0]) * u, y = s.ys[i0] + (s.ys[i1] - s.ys[i0]) * u;
      circle(x, y, 15, hexA(s.col, 0.16), hexA(s.col, 0.35), 1);
      sparkle(x, y, 13, s.col); circle(x, y, 3.5, C.white);
      g.globalAlpha = 1;
    }
  }

  const ctrlVal = key => { const c = CTRLS.find(c => c.key === key); const [a0, a1] = c.side; return (c.ang - a0) / (a1 - a0); };

  /* ---------- size and the loop ---------- */
  let visible = false, last = 0, raf = 0;
  function size() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = cv.clientWidth;
    cv.width = Math.round(w * dpr); cv.height = Math.round(w * H0 / W0 * dpr);
    g.setTransform(cv.width / W0, 0, 0, cv.height / H0, 0, 0);
    draw(0);
  }
  function draw(dt) { frame(dt); }
  function loop(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    draw(dt);
    raf = visible && !still ? requestAnimationFrame(loop) : 0;
  }
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
  // with Reduce Motion: a few frames after a touch, so the change settles, then still
  function settle() { if (!still) return kick(); let n = 0; const step = () => { draw(1 / 30); if (++n < 24) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }, { rootMargin: '60px' }).observe(cv);
  addEventListener('resize', size);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);

  /* ---------- touch: drag along the orbits, press, choose ---------- */
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W0, (e.clientY - r.top) / r.height * H0]; };
  function hit(x, y) {
    for (const c of CTRLS) { const [cx, cy] = P(c.r, c.ang); if (Math.hypot(x - cx, y - cy) < 34) return { kind: 'ctrl', c }; }
    for (let gi = 0; gi < GROUPS.length; gi++) for (let bi = 0; bi < GROUPS[gi].bodies.length; bi++) {
      const [bx, by] = P(R_BODY, GROUPS[gi].bodies[bi][0]); if (Math.hypot(x - bx, y - by) < 18) return { kind: 'prog', gi, bi };
    }
    for (const p of PH) if (Math.hypot(x - p.x, y - ROW) < 40) return { kind: 'ph', p };
    if (Math.hypot(x - 800, y - ROW - 6) < 44) return { kind: 'rec' };
    if (Math.hypot(x - 722, y - ROW - 9) < 22) return { kind: 'L' };
    if (Math.hypot(x - 878, y - ROW - 9) < 22) return { kind: 'R' };
    for (const s of SET) for (let i = 0; i < s.xs.length; i++) if (Math.hypot(x - s.xs[i], y - s.ys[i]) < 18) return { kind: 'set', s, i };
    return null;
  }
  // the angle of the pointer on a control's side of the sky, kept on its orbit
  function angOn(c, x, y) {
    let a = Math.atan2(y - CY, x - CX) / D;
    if (c.side === LEFT && a < 0) a += 360;
    return Math.max(c.side[0], Math.min(c.side[1], a));
  }
  let drag = null, lastTap = { t: 0, c: null };
  cv.addEventListener('pointerdown', e => {
    const [x, y] = at(e), h = hit(x, y);
    if (!h) return;
    e.preventDefault();
    if (h.kind === 'ctrl') {
      const now = performance.now();
      if (lastTap.c === h.c && now - lastTap.t < 350) { h.c.ang = h.c.def; lastTap = { t: 0, c: null }; settle(); return; }
      lastTap = { t: now, c: h.c };
      drag = h.c; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing';
    } else if (h.kind === 'prog') { st.group = h.gi; st.variant = h.bi; }
    else if (h.kind === 'ph') {
      if (h.p.key === 'BIG CRUNCH') { h.p.on = true; st.crunch = st.time; }
      else h.p.on = !h.p.on;
    } else if (h.kind === 'rec') rec.on = !rec.on;
    else if (h.kind === 'L') rec.L = !rec.L || !rec.R;
    else if (h.kind === 'R') rec.R = !rec.R || !rec.L;
    else if (h.kind === 'set') h.s.sel = h.i;
    settle();
  });
  cv.addEventListener('pointermove', e => {
    const [x, y] = at(e);
    if (drag) { drag.ang = angOn(drag, x, y); if (still) draw(1); return; }
    cv.style.cursor = hit(x, y) ? (hit(x, y).kind === 'ctrl' ? 'grab' : 'pointer') : 'default';
  });
  const up = () => { if (drag) { drag = null; cv.style.cursor = 'grab'; settle(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  /* ---------- the pad: a slow, spacious backdrop, unrelated to the controls ---------- */
  const btn = document.getElementById('gx-sound');
  let A = null, out = null, bus = null, timer = 0, chordIx = 0, playing = false;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const CHORDS = [[50, 57, 62, 64, 69], [46, 53, 58, 62, 65, 72], [43, 50, 57, 59, 62], [45, 52, 57, 60, 64, 71]];
  function setup() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    A = new AC();
    out = A.createGain(); out.gain.value = 0;
    const comp = A.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    out.connect(comp); comp.connect(A.destination);
    bus = A.createGain();
    // a long, dark hall made of decaying noise
    const sec = 6, len = Math.floor(A.sampleRate * sec), ir = A.createBuffer(2, len, A.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let lp = 0;
      for (let i = 0; i < len; i++) { lp += 0.35 * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - i / len, 2.2) * Math.min(1, i / (A.sampleRate * 0.03)); }
    }
    const verb = A.createConvolver(); verb.buffer = ir;
    const wet = A.createGain(), dry = A.createGain(); wet.gain.value = 1.1; dry.gain.value = 0.25;
    bus.connect(dry); dry.connect(out); bus.connect(verb); verb.connect(wet); wet.connect(out);
    return true;
  }
  // one chord: soft detuned voices under a slowly breathing filter, each placed in the field,
  // rising for four seconds, holding, and fading as the next comes in
  function chord() {
    const t = A.currentTime + 0.05, notes = CHORDS[chordIx++ % CHORDS.length];
    notes.forEach((m, i) => {
      const v = A.createGain(), f = A.createBiquadFilter(), pan = A.createStereoPanner ? A.createStereoPanner() : null;
      f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.value = 650 + i * 60;
      const lfo = A.createOscillator(), dep = A.createGain(); lfo.frequency.value = 0.04 + Math.random() * 0.05; dep.gain.value = 260;
      lfo.connect(dep); dep.connect(f.frequency);
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.03, t + 4 + i * 0.3);
      v.gain.setValueAtTime(0.03, t + 9); v.gain.linearRampToValueAtTime(0, t + 14);
      const oscs = [['sawtooth', -7], ['sawtooth', 6], ['triangle', 0]].map(([type, det]) => {
        const o = A.createOscillator(); o.type = type; o.frequency.value = mtof(m); o.detune.value = det + (Math.random() - 0.5) * 3;
        o.connect(f); return o;
      });
      f.connect(v);
      if (pan) { pan.pan.value = (i / Math.max(1, notes.length - 1) - 0.5) * 1.3; v.connect(pan); pan.connect(bus); } else v.connect(bus);
      [...oscs, lfo].forEach(o => { o.start(t); o.stop(t + 14.5); });
    });
    // a sub under the root and a faint high shimmer over the top
    const sub = A.createOscillator(), sg = A.createGain(); sub.type = 'sine'; sub.frequency.value = mtof(notes[0] - 12);
    sg.gain.setValueAtTime(0, t); sg.gain.linearRampToValueAtTime(0.05, t + 5); sg.gain.setValueAtTime(0.05, t + 9); sg.gain.linearRampToValueAtTime(0, t + 14);
    sub.connect(sg); sg.connect(bus); sub.start(t); sub.stop(t + 14.5);
    const hi = A.createOscillator(), hg = A.createGain(), trem = A.createOscillator(), tg = A.createGain();
    hi.type = 'sine'; hi.frequency.value = mtof(notes[notes.length - 1] + 12);
    trem.frequency.value = 0.2; tg.gain.value = 0.004; trem.connect(tg); tg.connect(hg.gain);
    hg.gain.setValueAtTime(0, t); hg.gain.linearRampToValueAtTime(0.006, t + 6); hg.gain.linearRampToValueAtTime(0, t + 14);
    hi.connect(hg); hg.connect(bus); [hi, trem].forEach(o => { o.start(t); o.stop(t + 14.5); });
  }
  function setSound(on) {
    if (on && !A && !setup()) return;
    playing = on;
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? 'Sound off' : 'Sound on';
    clearInterval(timer);
    const t = A.currentTime;
    out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t);
    if (on) {
      A.resume();
      out.gain.linearRampToValueAtTime(0.8, t + 2.5);
      chord(); timer = setInterval(chord, 9000);
    } else {
      out.gain.linearRampToValueAtTime(0, t + 1.8);
      setTimeout(() => { if (!playing) A.suspend(); }, 2200);
    }
  }
  if (btn) btn.addEventListener('click', () => setSound(!playing));
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) setSound(false); });

  size();
})();
