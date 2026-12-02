"use strict";

const adventCatchRoot = "assets/advent/day-3/";
const adventOrnaments = ["bola_vermella", "bola_daurada", "bola_blava", "bola_verda",
  "estrella", "basto_caramel", "campana", "ornament_lila"];

function playAdventCatch(stage, onComplete, onExit) {
  const title = "Atrapem les boles de Nadal!";
  const characters = [
    { name: "Hulk Pare Noel", file: "hulk_pare_noel", mouth: [0.57, 0.64, 0.34] },
    { name: "Gat Elf", file: "gat_elf", mouth: [0.51, 0.67, 0.39] },
  ];
  const goal = 50;
  const controller = new AbortController();
  const { signal } = controller;
  const keys = new Set();
  stage.innerHTML = `
    <header class="advent-catch-header">
      <button class="btn secondary" type="button" data-exit>← Calendari</button>
      <h2>${title}</h2>
      <button class="btn" type="button" data-pause disabled>Pausa</button>
    </header>
    <div class="advent-catch-hud">
      <strong data-character></strong>
      <div class="advent-catch-progress">
        <progress max="50" value="0" aria-label="Punts"></progress>
        <span data-score>0 / 50</span>
      </div>
      <span data-lives></span>
    </div>
    <div class="advent-catch-field">
      <canvas tabindex="0" aria-label="Zona de joc. Mou-te amb les fletxes o amb el punter."></canvas>
      <span class="advent-catch-feedback" aria-live="polite"></span>
      <div class="advent-catch-overlay">
        <div class="advent-catch-dialog">
          <h3></h3><p></p><button class="btn" type="button"></button>
        </div>
      </div>
    </div>`;
  const find = selector => stage.querySelector(selector);
  const canvas = find("canvas");
  const ctx = canvas.getContext("2d");
  const overlay = find(".advent-catch-overlay");
  const dialog = find(".advent-catch-dialog");
  const go = find(".advent-catch-dialog button");
  const pause = find("[data-pause]");
  const feedback = find(".advent-catch-feedback");
  const files = Object.fromEntries(adventOrnaments.map(name => [name, `decoracions/${name}.webp`]));
  Object.assign(files, {
    grinch: "obstacles/grinch.webp",
    trencada: "obstacles/bola_trencada.webp",
    ...Object.fromEntries(characters.map(({ file }) => [file, `personatges/${file}.webp`])),
  });
  const sprites = {};
  const width = 1000;
  let height, characterWidth, characterHeight;
  let phase = 0;
  let state = "intro";
  let score = 0, lives = 3, best = 0;
  let frame = 0, lastTick = 0, untilSpawn = 0, spawnCount = 0;
  let x = width / 2, target = null;
  let items = [], effects = [];
  let audio;
  let feedbackTime = 0;

  function updateHud() {
    find("[data-character]").textContent = `Fase ${phase + 1}/2 · ${characters[phase].name}`;
    find("progress").value = score;
    find("[data-score]").textContent = `${score} / ${goal}`;
    const hearts = find("[data-lives]");
    hearts.innerHTML = Array.from({ length: 3 }, (_, i) =>
      `<span aria-hidden="true"${i >= lives ? ' class="lost"' : ""}>♥</span>`).join("");
    hearts.setAttribute("aria-label", `${lives} de 3 vides`);
    hearts.setAttribute("role", "img");
  }

  function showMessage(heading, text, label, action, celebrate = false) {
    overlay.hidden = false;
    dialog.classList.toggle("celebrate", celebrate);
    find("h3").textContent = heading;
    find(".advent-catch-dialog p").textContent = text;
    go.textContent = label;
    go.disabled = !action;
    go.onclick = action;
    go.focus({ preventScroll: true });
  }

  function loadArt() {
    showMessage(title, "Carregant les decoracions…", "Carregant…");
    const paths = { ...files, background: "fons/fons_nadal.webp" };
    Promise.all(Object.entries(paths).map(([name, path]) => {
      const image = sprites[name] = new Image();
      image.src = adventCatchRoot + path;
      return image.decode();
    })).then(() => {
      if (signal.aborted) return;
      canvas.style.backgroundImage = `url("${sprites.background.src}")`;
      resize();
      showMessage(title, "Oh, no! Les decoracions de l'arbre de Nadal han sortit volant! Ajuda el Hulk Pare Noel i el Gat Elf a recuperar-les. Demà les necessitarem per decorar el nostre arbre de Nadal. Vigila amb el Grinch i les boles trencades!", "Comencem!", startPhase);
    }).catch(() => {
      if (!signal.aborted) showMessage(title, "No s’han pogut carregar les imatges del joc.", "Torna-ho a provar", loadArt);
    });
  }

  function clampX(value) {
    return Math.max(characterWidth / 2, Math.min(width - characterWidth / 2, value));
  }

  function mouth() {
    const [center, top, size] = characters[phase].mouth;
    return {
      x: x + (center - 0.5) * characterWidth,
      y: height - 12 - (1 - top) * characterHeight,
      half: size * characterWidth / 2,
    };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const sprite = sprites[characters[phase].file];
    if (!rect.width || !rect.height || !sprite?.naturalWidth) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    height = width * rect.height / rect.width;
    const aspect = sprite.naturalWidth / sprite.naturalHeight;
    characterHeight = Math.min(185 / aspect, height * 0.42);
    characterWidth = characterHeight * aspect;
    x = clampX(x);
    draw();
  }

  function drawSprite(image, centerX, centerY, maxSize) {
    const scale = maxSize / Math.max(image.naturalWidth, image.naturalHeight);
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    ctx.drawImage(image, centerX - w / 2, centerY - h / 2, w, h);
  }

  function draw() {
    const sprite = sprites[characters[phase].file];
    if (!ctx || !height || !sprite?.naturalWidth) return;
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const opening = mouth();
    const left = x - characterWidth / 2;
    const top = height - 12 - characterHeight;
    ctx.drawImage(sprite, left, top, characterWidth, characterHeight);
    for (const item of items) {
      drawSprite(sprites[item.name], item.x, itemY(item, opening), 49);
    }
    for (const effect of effects) {
      if (effect.kind !== "ornament") continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(opening.x - opening.half, opening.y - 60, opening.half * 2, 61);
      ctx.clip();
      ctx.globalAlpha = 1 - effect.age / 0.28;
      drawSprite(sprites[effect.name], opening.x + effect.offset * (1 - effect.age / 0.28),
        opening.y - 15 + effect.age * 125, 44 - effect.age * 100);
      ctx.restore();
    }
  }

  function tone(kind) {
    if (!audio || audio.state !== "running") return;
    const notes = { ornament: [660, 990], trencada: [260, 185], grinch: [150, 100] };
    const now = audio.currentTime;
    notes[kind].forEach((frequency, index) => {
      const start = now + index * 0.07;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.frequency.value = frequency;
      oscillator.type = kind === "grinch" ? "triangle" : "sine";
      gain.gain.setValueAtTime(0.055, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.17);
    });
  }

  function stopMotion() {
    cancelAnimationFrame(frame);
    keys.clear();
    target = null;
    pause.disabled = true;
  }

  function cleanup() {
    stopMotion();
    controller.abort();
    observer.disconnect();
    if (audio) audio.close().catch(() => {});
    stage.replaceChildren();
  }

  function startPhase() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    try {
      if (!audio && Audio) audio = new Audio();
      audio?.resume().catch(() => {});
    } catch { /* The game can run without audio. */ }
    score = best = spawnCount = 0;
    lives = 3;
    untilSpawn = 0.45;
    items = [];
    effects = [];
    x = width / 2;
    feedback.textContent = "";
    feedbackTime = 0;
    updateHud();
    resize();
    resume();
  }

  function resume() {
    state = "playing";
    overlay.hidden = true;
    pause.disabled = false;
    canvas.focus({ preventScroll: true });
    lastTick = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function pauseGame() {
    if (state !== "playing") return;
    state = "paused";
    stopMotion();
    showMessage("Pausa", `Fase ${phase + 1}/2 · ${characters[phase].name}`, "Continua", resume);
  }

  function spawn() {
    // At most one obstacle for every three decorations, with no simultaneous drops.
    const hazard = spawnCount++ % 4 === 3;
    const name = hazard ? (Math.random() < 0.48 ? "grinch" : "trencada")
      : adventOrnaments[Math.floor(Math.random() * adventOrnaments.length)];
    const { x: openingX, half } = mouth();
    const offset = openingX - x;
    const min = characterWidth / 2 + offset - half * 0.6;
    const max = width - characterWidth / 2 + offset + half * 0.6;
    items.push({ name, kind: hazard ? name : "ornament", x: min + Math.random() * (max - min),
      time: 0, flight: 3.4 - best * 0.023, checked: false });
    untilSpawn = 1.14 - best * 0.008;
  }

  function itemY(item, opening) {
    return -27 + (opening.y + 12) * item.time / item.flight;
  }

  function apply(item, opening) {
    if (item.kind === "ornament") score++;
    else if (item.kind === "trencada") score = Math.max(0, score - 5);
    else lives--;
    best = Math.max(score, best);
    tone(item.kind);
    effects.push({ ...item, offset: item.x - opening.x, age: 0 });
    feedbackTime = 0.7;
    feedback.dataset.kind = item.kind;
    feedback.textContent = { ornament: "+1 punt", trencada: "−5 punts", grinch: "−1 vida" }[item.kind];
    updateHud();

    if (lives === 0) {
      state = "ended";
      stopMotion();
      showMessage("Has esgotat les vides", `Has fet ${score} punts. Pots repetir la fase ${phase + 1}.`, "Repeteix la fase", startPhase);
    } else if (score === goal) {
      state = "ended";
      stopMotion();
      if (phase === 0) {
        showMessage("✨ Fase 1 superada!", "El Hulk Pare Noel ja té 50 decoracions. Ara és el torn del Gat Elf!", "Juga amb el Gat Elf", () => {
          phase = 1;
          startPhase();
        }, true);
      } else {
        cleanup();
        onComplete();
      }
    }
  }

  function tick(now) {
    if (state !== "playing") return;
    const dt = Math.min(0.04, Math.max(0, (now - lastTick) / 1000));
    lastTick = now;
    const direction = Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
    if (direction) {
      target = null;
      x = clampX(x + direction * 730 * dt);
    } else if (target !== null) {
      const delta = Math.min(920 * dt, Math.max(-920 * dt, target - x));
      x = clampX(x + delta);
    }
    untilSpawn -= dt;
    if (untilSpawn <= 0) spawn();
    const opening = mouth();
    for (const effect of effects) effect.age += dt;
    effects = effects.filter(effect => effect.age < 0.28);
    feedbackTime -= dt;
    if (feedbackTime <= 0) feedback.textContent = "";

    for (const item of items) {
      item.time += dt;
      // Only test the first crossing of the mouth; objects below it cannot be caught.
      if (item.checked || item.time < item.flight) continue;
      item.checked = true;
      if (Math.abs(item.x - opening.x) > opening.half) continue;
      item.caught = true;
      apply(item, opening);
      if (state !== "playing") break;
    }
    if (signal.aborted) return;
    items = items.filter(item => !item.caught && itemY(item, opening) < height + 40);
    draw();
    if (state === "playing") frame = requestAnimationFrame(tick);
  }

  function movePointer(event) {
    if (state !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    target = clampX((event.clientX - rect.left) * width / rect.width - (mouth().x - x));
  }

  canvas.addEventListener("pointerdown", event => {
    if (state !== "playing") return;
    canvas.setPointerCapture(event.pointerId);
    movePointer(event);
  }, { signal });
  canvas.addEventListener("pointermove", event => {
    if (event.pointerType === "mouse" || canvas.hasPointerCapture(event.pointerId)) movePointer(event);
  }, { signal });
  window.addEventListener("keydown", event => {
    if (state !== "playing") return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      keys.add(event.key);
    } else if (event.key === "Escape") pauseGame();
  }, { signal });
  window.addEventListener("keyup", event => keys.delete(event.key), { signal });
  window.addEventListener("blur", pauseGame, { signal });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseGame();
  }, { signal });
  pause.onclick = pauseGame;
  find("[data-exit]").onclick = onExit;
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  updateHud();
  loadArt();
  return cleanup;
}
