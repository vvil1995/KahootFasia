"use strict";

const adventSnowLevels = [
  { title: "Entrenament", goal: 10, spots: 3, windowMs: 3700, simultaneous: 1, attackEvery: 6 },
  { title: "La batalla", goal: 15, spots: 5, windowMs: 3100, simultaneous: 1, attackEvery: 4 },
  { title: "La gran batalla", goal: 20, spots: 7, windowMs: 2650, simultaneous: 3, attackEvery: 3 },
];

function playAdventSnowBattle(stage, reward, onComplete, onExit, onReplay) {
  const sprite = name => `assets/advent/day-10/${name}.webp`;
  const types = {
    rival: { label: "Rival", sign: "🎯", sprites: ["guineu-grinch", "conill-grinch"] },
    attacker: { label: "Atacant", sign: "❗", sprites: ["os-rentador-grinch"] },
    friend: { label: "Amic", sign: "🤝", sprites: ["gat-elf", "capibara-noel"] },
  };
  stage.innerHTML = `
    <header class="advent-tree-header">
      <button type="button" class="btn secondary" data-back>← Calendari</button>
      <h2 tabindex="-1">La gran batalla de neu</h2>
      <button type="button" class="btn secondary" data-mute aria-pressed="false">Silencia el so</button>
      <button type="button" class="btn" data-pause disabled>Pausa</button>
    </header>
    <div class="advent-snow-hud">
      <strong data-level></strong>
      <div class="advent-snow-points"><strong data-remaining></strong><div><progress aria-label="Punts"></progress> <span data-score></span></div></div>
      <div>Vides <span data-hearts role="img"></span></div>
    </div>
    <div class="advent-snow-field">
      <div class="advent-snow-spots"></div>
      <div class="advent-snow-fx" aria-hidden="true"></div>
      <img class="advent-snow-player" alt="">
      <div class="advent-snow-surface" aria-hidden="true"></div>
      <div class="advent-snow-overlay">
        <div class="advent-snow-dialog">
          <h3></h3>
          <p data-message></p>
          <div class="advent-snow-legend">
            <section>
              <div><img src="${sprite("guineu-grinch")}" alt=""><img src="${sprite("conill-grinch")}" alt=""></div>
              <strong>🎯 Llança la bola</strong><small>Rivals de Grinch · +1 punt</small>
            </section>
            <section>
              <div><img src="${sprite("os-rentador-grinch")}" alt=""></div>
              <strong>❗ Atura’l primer</strong><small>El Grinch amb bola et pot treure una vida.</small>
            </section>
            <section>
              <div><img src="${sprite("gat-elf")}" alt=""><img src="${sprite("capibara-noel")}" alt=""></div>
              <strong>🤝 Deixa’ls passar</strong><small>L’elf i el Pare Noel són amics · −2 si els toques.</small>
            </section>
          </div>
          <img data-prize hidden>
          <p data-save role="status"></p>
          <button type="button" class="btn" data-action></button>
        </div>
      </div>
    </div>
    <p data-feedback role="status"></p>`;
  const find = selector => stage.querySelector(selector);
  const field = find(".advent-snow-field");
  const spots = find(".advent-snow-spots");
  const fx = find(".advent-snow-fx");
  const overlay = find(".advent-snow-overlay");
  const action = find("[data-action]");
  const pause = find("[data-pause]");
  const mute = find("[data-mute]");
  const feedback = find("[data-feedback]");
  const saveStatus = find("[data-save]");
  const top = [[18, 30], [50, 30], [82, 30]];
  const bottom = [[13, 65], [38, 65], [62, 65], [87, 65]];
  const player = [50, 87];
  const controller = new AbortController();
  const { signal } = controller;
  const bear = find(".advent-snow-player");
  bear.src = sprite("os-polar");
  let throwMotion;
  const prize = find("[data-prize]");
  prize.src = reward.image;
  prize.alt = reward.name;

  let phase = "intro", level = 0, score = 0, lives = 3, wave = 0;
  let time = 0, last = 0, raf = 0, nextWave = 0, muted = false;
  let positions = [], targets = [], effects = [];
  let audio, volume;

  function enableAudio() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (muted || !Audio) return;
      if (!audio) {
        audio = new Audio();
        volume = audio.createGain();
        volume.connect(audio.destination);
      }
      audio.resume().catch(() => {});
    } catch { /* The game can run without sound. */ }
  }

  function sound(kind) {
    if (muted || !audio || audio.state !== "running") return;
    const oscillator = audio.createOscillator(), envelope = audio.createGain();
    const now = audio.currentTime;
    const [high, low] = { hit: [440, 780], friend: [330, 205], incoming: [155, 75] }[kind];
    oscillator.type = kind === "hit" ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(high, now);
    oscillator.frequency.exponentialRampToValueAtTime(low, now + .16);
    envelope.gain.setValueAtTime(.07, now);
    envelope.gain.exponentialRampToValueAtTime(.001, now + .2);
    oscillator.connect(envelope).connect(volume);
    oscillator.start(now);
    oscillator.stop(now + .21);
  }

  function hud() {
    const { goal, title } = adventSnowLevels[level];
    find("[data-level]").textContent = `Nivell ${level + 1}/${adventSnowLevels.length} · ${title}`;
    find("progress").max = goal;
    find("progress").value = score;
    find("[data-score]").textContent = `${score} / ${goal} punts`;
    const remaining = goal - score;
    find("[data-remaining]").textContent = remaining === 1 ? "Falta 1 punt" : `Falten ${remaining} punts`;
    const hearts = find("[data-hearts]");
    hearts.innerHTML = Array.from({ length: 3 }, (_, i) =>
      `<span aria-hidden="true"${i >= lives ? ' class="lost"' : ""}>♥</span>`).join("");
    hearts.setAttribute("aria-label", `${lives} de 3 vides`);
  }

  function message(heading, text, label, callback) {
    overlay.hidden = false;
    find("h3").textContent = heading;
    find("[data-message]").textContent = text;
    find(".advent-snow-legend").hidden = phase !== "intro";
    action.textContent = label;
    action.onclick = callback;
    action.disabled = !callback;
    if (callback) action.focus({ preventScroll: true });
    pause.disabled = true;
  }

  function placeElement(element, [x, y]) {
    element.style.left = x + "%";
    element.style.top = y + "%";
  }

  function setupSpots() {
    positions = level === 0 ? top : level === 1 ? top.concat([[28, 65], [72, 65]]) : top.concat(bottom);
    spots.replaceChildren();
    for (const [index, position] of positions.entries()) {
      const spot = document.createElement("div");
      spot.className = "advent-snow-spot";
      placeElement(spot, position);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "advent-snow-target";
      button.hidden = true;
      button.innerHTML = '<img alt=""><span aria-hidden="true"></span>';
      button.onclick = () => shoot(index);
      const wall = document.createElement("div");
      wall.className = "advent-snow-wall";
      spot.append(button, wall);
      spots.append(spot);
    }
  }

  function start() {
    enableAudio();
    score = 0;
    lives = 3;
    wave = 0;
    time = 0;
    nextWave = 550;
    targets = [];
    effects = [];
    fx.replaceChildren();
    field.classList.remove("hit");
    feedback.textContent = "";
    setupSpots();
    hud();
    resume();
  }

  function stop() {
    field.classList.remove("playing");
    throwMotion?.cancel();
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function resume() {
    phase = "playing";
    field.classList.add("playing");
    overlay.hidden = true;
    pause.disabled = false;
    for (const target of targets) if (target.active) target.button.disabled = false;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  function pauseGame() {
    if (phase !== "playing") return;
    stop();
    phase = "paused";
    for (const target of targets) target.button.disabled = true;
    message("Pausa", "Torna a la batalla quan estiguis a punt.", "Continua", resume);
  }

  function spawn() {
    const settings = adventSnowLevels[level];
    ++wave;
    const attack = wave % settings.attackEvery === 0;
    const friend = level > 0 && wave % (level === 1 ? 4 : 3) === 1;
    const kinds = [attack ? "attacker" : friend ? "friend" : "rival"];
    if (settings.simultaneous > 1) {
      kinds.push("rival");
      if (wave % 2 === 0) kinds.push("rival");
    }
    const slots = fasiaAdventShuffle(positions.map((_, index) => index));
    targets = kinds.map((kind, index) => {
      const slot = slots[index];
      const button = spots.children[slot].querySelector("button");
      const { label, sign, sprites } = types[kind];
      button.querySelector("img").src = sprite(sprites[Math.floor(Math.random() * sprites.length)]);
      button.querySelector("span").textContent = `${sign} ${label}`;
      button.setAttribute("aria-label", label);
      button.dataset.kind = kind;
      button.disabled = false;
      button.hidden = false;
      return { kind, slot, button, active: true, end: time + settings.windowMs };
    });
  }

  function hide(target) {
    target.active = false;
    target.button.hidden = true;
    target.button.disabled = true;
  }

  function projectile(from, to, incoming, impact) {
    const node = document.createElement("i");
    node.className = "advent-snow-ball";
    fx.append(node);
    placeElement(node, from);
    effects.push({ node, start: time, duration: incoming ? 520 : 370, from, to, impact });
  }

  function burst(position, incoming) {
    const node = document.createElement("i");
    node.className = "advent-snow-burst";
    fx.append(node);
    placeElement(node, position);
    if (incoming) field.classList.add("hit");
    effects.push({
      node, start: time, duration: 430,
      impact: () => { if (incoming) field.classList.remove("hit"); },
    });
  }

  function throwFromPaw(targetX) {
    const direction = targetX < player[0] ? -1 : 1;
    bear.style.setProperty("--facing", direction);
    throwMotion?.cancel();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      throwMotion = bear.animate([
        { rotate: `${-4 * direction}deg` },
        { rotate: `${11 * direction}deg`, translate: `${5 * direction}px -4px`, offset: .35 },
        { rotate: "0deg", translate: "0 0" },
      ], { duration: 330, easing: "ease-out" });
    }
    // The raised paw is near the upper outside corner of the square sprite.
    const size = Math.min(bear.clientWidth, bear.clientHeight);
    return [player[0] + direction * 38 * size / field.clientWidth,
      player[1] - 25 * size / field.clientHeight];
  }

  function shoot(slot) {
    const target = targets.find(item => item.slot === slot && item.active);
    if (phase !== "playing" || !target || time >= target.end) return;
    enableAudio();
    target.active = false;
    target.button.disabled = true;
    const position = positions[slot];
    projectile(throwFromPaw(position[0]), [position[0], position[1] - 4], false, () => {
      hide(target);
      burst(position, false);
      if (target.kind === "friend") {
        score = Math.max(0, score - 2);
        feedback.textContent = "Era un amic! −2 punts.";
        sound("friend");
      } else {
        score++;
        feedback.textContent = "Ben encertat! +1 punt.";
        sound("hit");
      }
      hud();
      if (score === adventSnowLevels[level].goal) finishLevel();
    });
  }

  function incoming(target) {
    const position = positions[target.slot];
    projectile([position[0], position[1] - 4], player, true, () => {
      lives--;
      feedback.textContent = "T’ha tocat una bola de neu! −1 vida.";
      sound("incoming");
      burst(player, true);
      hud();
      if (!lives) {
        phase = "retry";
        stop();
        message("Has esgotat les vides", "Pots tornar a provar aquest nivell.", "Repeteix el nivell", start);
      }
    });
  }

  function tick(now) {
    if (phase !== "playing") return;
    time += Math.min(42, Math.max(0, now - last));
    last = now;
    for (const target of targets) {
      if (!target.active || time < target.end) continue;
      hide(target);
      if (target.kind === "attacker") incoming(target);
    }

    for (const effect of effects.slice()) {
      const progress = Math.min(1, (time - effect.start) / effect.duration);
      if (effect.from) {
        const [x0, y0] = effect.from, [x1, y1] = effect.to;
        placeElement(effect.node, [x0 + (x1 - x0) * progress,
          y0 + (y1 - y0) * progress - Math.sin(Math.PI * progress) * 11]);
      } else {
        effect.node.style.opacity = 1 - progress;
        effect.node.style.transform = `translate(-50%, -50%) scale(${.55 + progress * 1.65})`;
      }
      if (progress === 1) {
        effects.splice(effects.indexOf(effect), 1);
        effect.node.remove();
        effect.impact();
        if (phase !== "playing") return;
      }
    }

    if (!targets.some(target => target.active) && !effects.length) {
      if (targets.length) {
        targets = [];
        nextWave = time + 470;
      } else if (time >= nextWave) spawn();
    }
    raf = requestAnimationFrame(tick);
  }

  function finishLevel() {
    stop();
    for (const target of targets) hide(target);
    fx.replaceChildren();
    if (level < adventSnowLevels.length - 1) {
      phase = "next";
      message(`Nivell ${level + 1} superat!`, "Tens tres vides noves per a la ronda següent.", "Nivell següent", () => {
        level++;
        start();
      });
      return;
    }
    phase = "finished";
    field.classList.add("celebrate");
    prize.hidden = false;
    message("🎉 Victòria!", "Ets un autèntic guerrer del gel! Has guanyat la gran batalla de neu de Fàsia Verse!", "Torna a jugar");
    saveReward();
  }

  async function saveReward() {
    action.disabled = true;
    saveStatus.textContent = "Estem desant la recompensa…";
    try {
      await onComplete();
      if (signal.aborted) return;
      saveStatus.textContent = `${reward.name} desbloquejat!`;
      action.textContent = "Torna a jugar";
      action.onclick = onReplay;
    } catch (error) {
      if (signal.aborted) return;
      console.error("Fàsia Advent", error);
      saveStatus.textContent = "Encara no hem pogut desar la recompensa.";
      action.textContent = "Torna a desar el premi";
      action.onclick = saveReward;
    }
    action.disabled = false;
    action.focus({ preventScroll: true });
  }

  mute.onclick = () => {
    muted = !muted;
    if (volume) volume.gain.value = muted ? 0 : 1;
    if (!muted) enableAudio();
    mute.setAttribute("aria-pressed", String(muted));
    mute.textContent = muted ? "Activa el so" : "Silencia el so";
  };
  find("[data-back]").onclick = onExit;
  pause.onclick = pauseGame;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseGame();
  }, { signal });
  window.addEventListener("blur", pauseGame, { signal });
  setupSpots();
  hud();
  message("La gran batalla de neu", "Ja tenim l'arbre de Nadal decorat i il·luminat! Ara toca sortir a jugar amb la neu. Ajuda l'Os Polar Guerrer de Gel a guanyar la gran batalla de boles de neu. Però vigila, no tots els animals són rivals!", "Comencem!", start);
  return () => {
    stop();
    controller.abort();
    if (audio) audio.close().catch(() => {});
    stage.replaceChildren();
  };
}
