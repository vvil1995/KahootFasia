"use strict";

const adventStarLevels = [
  { boxes: 3, swaps: 3, duration: 1350 },
  { boxes: 3, swaps: 5, duration: 1210 },
  { boxes: 4, swaps: 5, duration: 1090 },
  { boxes: 4, swaps: 7, duration: 980 },
  { boxes: 5, swaps: 8, duration: 880 },
];

function playAdventHiddenStar(stage, onExit, onComplete) {
  const root = "assets/advent/day-14/";
  const star = "assets/advent/day-3/decoracions/estrella.webp";
  stage.innerHTML = `
    <header class="advent-tree-header"><button class="btn secondary" data-back>← Calendari</button><h2>On és el regal?</h2></header>
    <section class="star-intro">
      <img src="${root}portada.webp" alt="Tres regals al taller de Nadal, amb una estrella sobre la caixa oberta.">
      <p>Fixa't bé en quin regal amaga l'estrella! Les caixes es mouran i hauràs de descobrir on s'amaga.</p>
      <button class="btn" data-start>Comencem!</button>
    </section>
    <section class="star-game" hidden>
      <div class="star-hud"><strong data-level></strong><span data-score></span></div>
      <p role="status" data-cue></p>
      <div class="star-table" role="group" aria-label="Caixes de regal"></div>
    </section>`;
  const find = s => stage.querySelector(s);
  const table = find(".star-table"), cue = find("[data-cue]");
  let level = 0, hits = 0, boxes = [], target, phase = "intro", elapsed = 0;
  let pair = 0, swaps = 0, frame, last, closed = false;
  const settings = () => adventStarLevels[level];
  const center = slot => (slot + .5) * 100 / settings().boxes;
  function place(box, slot, arc = 0) {
    box.style.left = center(slot) + "%";
    box.style.top = (55 + arc * 23) + "%";
  }
  function reveal(box, open) {
    box.querySelector(".star-package").src = root + (open ? "regal-obert.webp" : "regal-tancat.webp");
    box.querySelector(".star-token").hidden = !open;
  }
  function setPhase(next, text) {
    phase = next;
    elapsed = 0;
    cue.textContent = text;
  }
  function score() {
    find("[data-level]").textContent = `Nivell ${level + 1} de 5`;
    find("[data-score]").textContent = `Encerts: ${hits} de 3`;
  }
  function round() {
    table.replaceChildren();
    const count = settings().boxes;
    table.style.setProperty("--count", count);
    boxes = Array.from({ length: count }, (_, slot) => {
      const box = document.createElement("button");
      box.type = "button";
      box.className = "star-box";
      box.disabled = true;
      box.innerHTML = `<img class="star-package" src="${root}regal-tancat.webp" alt=""><img class="star-token" src="${star}" alt="" hidden>`;
      box.onclick = () => answer(box);
      place(box, slot);
      table.append(box);
      return box;
    });
    swaps = 0;
    target = boxes[Math.floor(Math.random() * count)];
    reveal(target, true);
    score();
    setPhase("show", "Mira on és l’estrella.");
  }
  function nextSwap() {
    // Neighbouring boxes take opposite arcs, so both remain visible at the crossing.
    const options = boxes.slice(0, -1).map((_, i) => i).filter(i =>
      swaps ? i !== pair : boxes[i] === target || boxes[i + 1] === target);
    pair = options[Math.floor(Math.random() * options.length)];
    setPhase("swap", "Segueix les caixes amb la mirada.");
  }
  function answer(box) {
    if (phase !== "choose") return;
    boxes.forEach(b => { b.disabled = true; });
    const correct = box === target;
    if (correct) hits++;
    score();
    reveal(target, true);
    setPhase("feedback", correct ? "L’has trobada!" : "Mira, l’estrella era aquí. Tornem-hi!");
    if (correct) target.classList.add("star-sparkle");
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    if (closed) return;
    elapsed += document.hidden ? 0 : Math.min(60, Math.max(0, now - last));
    last = now;
    if (phase === "show" && elapsed >= 2000) {
      reveal(target, false);
      setPhase("shut", "Ara s’amaga…");
    } else if (phase === "shut" && elapsed >= 480) nextSwap();
    else if (phase === "swap") {
      const t = Math.min(1, elapsed / settings().duration);
      const x = t * t * (3 - 2 * t), arc = Math.sin(Math.PI * t);
      place(boxes[pair], pair + x, -arc);
      place(boxes[pair + 1], pair + 1 - x, arc);
      if (t === 1) {
        [boxes[pair], boxes[pair + 1]] = [boxes[pair + 1], boxes[pair]];
        swaps++;
        if (swaps === settings().swaps) {
          setPhase("choose", "Quin regal amaga l’estrella? Tria’n un.");
          boxes.forEach((box, i) => {
            box.disabled = false;
            box.setAttribute("aria-label", `Regal ${i + 1} de ${boxes.length}`);
            table.append(box);
          });
          return;
        }
        setPhase("rest", "Segueix les caixes amb la mirada.");
      }
    } else if (phase === "rest" && elapsed >= 200) nextSwap();
    else if (phase === "feedback" && elapsed >= 1850) {
      if (hits === 3) {
        if (level === adventStarLevels.length - 1) { onComplete(); return; }
        level++;
        hits = 0;
      }
      round();
    }
    frame = requestAnimationFrame(tick);
  }
  find("[data-back]").onclick = onExit;
  const start = find("[data-start]");
  start.onclick = async () => {
    start.disabled = true;
    try {
      await Promise.all([root + "regal-obert.webp", root + "regal-tancat.webp", root + "taller.webp", star].map(src => {
        const image = new Image();
        image.src = src;
        return image.decode();
      }));
    } catch {
      start.textContent = "Torna a carregar les imatges";
      start.disabled = false;
      return;
    }
    if (closed) return;
    find(".star-intro").hidden = true;
    find(".star-game").hidden = false;
    round();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  start.focus({ preventScroll: true });
  return () => { closed = true; cancelAnimationFrame(frame); stage.replaceChildren(); };
}
