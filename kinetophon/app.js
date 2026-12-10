/* Kinetophon · the page: the subject shelf, and the buffer strip drawn the way the plugin draws it. */
(() => {
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  // ---- the shelf ----
  const SUBJECTS = [
    ["Harmonic Series", "short loops layered at several speeds", "--red", [["×1 ×2", "loops at the input speed and an octave up"], ["×½ ×1", "loops at the input speed and an octave down"], ["×2", "every loop an octave up"], ["×½…×4", "loops from an octave down to two up"]]],
    ["Combinatorics", "short samples rearranged into new sequences", "--blue", [["Shuffle", "samples shuffled and filtered into random rhythms"], ["Bounce", "samples alternating between two speeds"], ["Layers", "overlapping layers under filter sweeps"], ["Crushed", "interlocking rhythmic layers, crushed"]]],
    ["Doppler Effect", "overlapping loops that glide in pitch", "--yellow", [["½ – 1", "gliding between half and full speed"], ["2 – ½", "gliding between double and half speed"], ["1 – 2", "gliding between full and double speed"], ["Both ways", "gliding up and down at once"]]],
    ["Diffusion", "clusters of grains washing into one another", "--teal", [["Stretch", "a short, diffused stretch"], ["Random", "many randomised grains"], ["×1 ×2", "grains at full and double speed"], ["×½ ×1", "grains at full and half speed"]]],
    ["Oscillations", "cyclical micro-loops winding into drones", "--magenta", [["Breath", "a drone whose length breathes"], ["Sub", "a sub-octave drone under filter sweeps"], ["Resonant", "drones through resonant band-passes"], ["Follow", "drone length following the playing"]]],
    ["Chain Reactions", "chains of the most recent onsets", "--orange", [["Repeat", "the latest onset, repeated"], ["Phase", "copies of the latest onset, phasing"], ["Cascade", "cascading chains of recent onsets"], ["Cascade ×2", "cascades with double-speed grains"]]],
    ["Probability", "the input redrawn in bursts", "--olive", [["Runs", "the playing rearranged, with runs of recent notes"], ["Pitch", "rearranged and pitch-shifted"], ["Soft", "filtered fragments overlapping and fading"], ["Crushed", "rearranged, pitch-shifted and crushed"]]],
    ["Interference", "the dry line interrupted by altered copies", "--blue", [["Glitch", "the dry line broken by altered copies"], ["Pitch", "interruptions at other pitches"], ["Sweep", "interruptions through filter sweeps and delay"], ["Crushed", "crushed, drastic interruptions"]]],
    ["Sequences", "recent onsets read out as arpeggios", "--red", [["Plain", "arpeggios of the latest onsets"], ["Speeds", "arpeggios at several speeds"], ["Filters", "arpeggios with a random filter per step"], ["Crushed", "crushed arpeggios"]]],
    ["Crystallography", "delay taps in rhythmic lattices", "--teal", [["Linear", "taps in a plain, linear pattern"], ["Lattice 2", "taps in a second pattern"], ["Lattice 3", "taps in a third pattern"], ["Lattice 4", "taps in a fourth pattern"]]],
    ["Optics", "delay taps refracted through filters and pitch", "--yellow", [["Envelope", "taps through envelope-driven filters"], ["Band", "taps through resonant band-passes"], ["Pitch", "taps shifted in pitch"], ["Grains", "taps cross-fading with double-speed grains"]]],
  ];
  const shelf = document.getElementById("shelf"), vols = document.getElementById("volumes");
  const ROMAN = ["I", "II", "III", "IV"];
  const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  function pick(k) {
    [...shelf.children].forEach((b, i) => b.setAttribute("aria-checked", i === k ? "true" : "false"));
    const [, , c, v] = SUBJECTS[k];
    vols.innerHTML = v.map(([n, d], i) => `<div class="vol" style="--c:var(${c})"><span class="n">VOLUME ${ROMAN[i]}</span><b>${esc(n)}</b><span>${esc(d)}</span></div>`).join("");
  }
  SUBJECTS.forEach(([n, d, c], k) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "book"; b.setAttribute("role", "radio"); b.style.setProperty("--c", `var(${c})`);
    b.innerHTML = `${esc(n)}<small>${esc(d)}</small>`;
    b.addEventListener("click", () => pick(k));
    shelf.appendChild(b);
  });
  pick(10);

  // ---- the buffer strip ----
  const cv = document.getElementById("buf"), btn = document.getElementById("buf-play");
  if (!cv) return;
  const g = cv.getContext("2d"), N = 256;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // a made-up phrase: bursts of different loudness, as a played part has
  const amp = Array.from({ length: N }, (_, i) => {
    const burst = Math.max(0, Math.sin(i * 0.21) * 0.6 + Math.sin(i * 0.067 + 1) * 0.5);
    return Math.min(1, 0.08 + burst * 0.9 + 0.1 * Math.abs(Math.sin(i * 2.3)));
  });
  let head = 0, run = false, wrapped = false, last = 0, t = 0;
  function draw() {
    const W = cv.width, H = cv.height, bw = W / N;
    g.clearRect(0, 0, W, H);
    const ink = css("--ink"), blue = css("--blue"), red = css("--red"), ochre = css("--ochre"), soft = css("--line");
    // the playing stretch: a short loop that moves around the recorded part
    const len = 38, start = Math.floor((Math.sin(t * 0.35) * 0.5 + 0.5) * Math.max(1, head - len - 40));
    g.fillStyle = soft; g.fillRect(0, H / 2 - 0.5, W, 1);
    for (let i = 0; i < N; i++) {
      let col = null, h = amp[i];
      const behind = (head - i + N) % N;
      if (i > head && !wrapped) { continue; }
      if (behind < 14 && run) col = red;                    // being recorded
      else if (i >= start && i < start + len && i < head) col = blue;   // being played
      else if (wrapped && i > head && i < head + 40) col = ochre;       // about to be replaced
      else col = ink;
      g.fillStyle = col;
      const bh = Math.max(2, h * (H - 20));
      g.fillRect(i * bw + 0.5, (H - bh) / 2, Math.max(1, bw - 1.5), bh);
    }
    g.fillStyle = red; g.fillRect(head * bw - 1, 4, 3, H - 8);
  }
  function tick(ts) {
    if (!run) return;
    const dt = Math.min(60, ts - last); last = ts; t += dt / 1000;
    head += dt / 70;
    if (head >= N) { head = 0; wrapped = true; }
    draw(); requestAnimationFrame(tick);
  }
  btn.addEventListener("click", () => {
    run = !run; btn.setAttribute("aria-pressed", run); btn.textContent = run ? "❚❚" : "▶";
    if (run) { last = performance.now(); requestAnimationFrame(tick); } else draw();
  });
  head = Math.floor(N * 0.62); wrapped = reduce; // at rest: most of the memory already written
  draw();
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);
})();
