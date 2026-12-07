/* Harmonices Looper page: one sound sample, its waveform drawn from precomputed peaks. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const player = $('#player'), track = $('.track');
  if (!player || !track) return;
  const wave = $('.wave', track), btn = $('.play', track);

  function draw(p) {
    wave.replaceChildren();
    for (let i = 0; i < 120; i++) {
      const b = document.createElement('i');
      b.style.height = Math.max(6, Math.round((p ? p[i] : (i % 9 < 3 ? 0.6 : 0.15)) * 100)) + '%';
      wave.appendChild(b);
    }
  }
  function paint(frac) {
    const bars = wave.children, k = Math.round(frac * bars.length);
    for (let i = 0; i < bars.length; i++) bars[i].classList.toggle('p', i < k);
    wave.setAttribute('aria-valuenow', Math.round(frac * 100));
  }
  function setOn(on) {
    track.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
  }
  function play() {
    if (!player.src) player.src = track.dataset.src;
    player.play().then(() => setOn(true)).catch(() => setOn(false));
  }
  btn.addEventListener('click', () => (player.paused ? play() : (player.pause(), setOn(false))));
  player.addEventListener('timeupdate', () => { if (player.duration) paint(player.currentTime / player.duration); });
  player.addEventListener('ended', () => { setOn(false); paint(0); });

  const seek = f => {
    if (player.paused) play();
    const go = () => { player.currentTime = f * player.duration; };
    player.duration ? go() : player.addEventListener('loadedmetadata', go, { once: true });
  };
  const at = e => { const r = wave.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  wave.addEventListener('pointerdown', e => {
    seek(at(e));
    const mv = ev => seek(at(ev));
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
  wave.addEventListener('keydown', e => {
    if (!player.duration) return;
    const d = { ArrowRight: 5, ArrowLeft: -5 }[e.key];
    if (d) { player.currentTime = Math.max(0, Math.min(player.duration, player.currentTime + d)); e.preventDefault(); }
  });

  draw(null);
  fetch('audio/peaks.json').then(r => r.json()).then(j => draw(j[track.dataset.key])).catch(() => {});
})();
