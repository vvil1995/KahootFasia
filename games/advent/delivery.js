"use strict";

const adventDeliveryLevels = [
  { title: "Aprenent del Pare Noel", goal: 5, speed: 128, width: 114 },
  { title: "Repartidor expert", goal: 7, speed: 151, width: 94 },
  { title: "La gran nit de Nadal", goal: 10, speed: 174, width: 78 },
];

function playAdventDelivery(stage, onExit, onComplete) {
  const root = "assets/advent/day-11/";
  const houses = ["casa-avet", "casa-carmesina", "casa-daurada"];
  const gifts = ["regal-vermell", "regal-verd", "regal-blau"];
  stage.innerHTML = `
    <header class="advent-tree-header">
      <button class="btn secondary" data-back>← Calendari</button>
      <h2>Missió Repartir el Nadal</h2>
      <button class="btn secondary" data-sound aria-pressed="false">Silencia el so</button>
      <button class="btn secondary" data-pause disabled>Pausa</button>
    </header>
    <div class="delivery-hud" hidden><strong data-level></strong><span data-score></span><span data-lives role="img"></span></div>
    <svg class="delivery-scene" role="img" aria-label="El trineu sobrevola les xemeneies del poble" hidden>
      <g data-houses></g><g data-gifts></g><image data-team href="${root}trineu.webp" x="48" y="52" width="218" height="84"/><g data-fx></g>
    </svg>
    <div class="delivery-controls" hidden><button class="btn secondary" data-brake aria-pressed="false">Frenar</button><button class="btn" data-drop>Llançar</button></div>
    <p data-status role="status"></p>
    <section class="delivery-card">
      <img class="delivery-cover" src="${root}portada.webp" alt="El Hulk i el Capibara Ren sobrevolen el poble amb el trineu ple de regals.">
      <h3></h3><p data-message></p>
      <div class="delivery-guide"><span><kbd>←</kbd> Mantén per frenar</span><span><kbd>↓</kbd> o <kbd>Espai</kbd> Llança</span>
      <span><img src="${root}regal-vermell.webp" alt="Regal"> → <img src="${root}xemeneia.webp" alt="Dins la xemeneia"></span></div>
      <button class="btn" data-action></button>
    </section>`;
  const find = s => stage.querySelector(s);
  const scene = find("svg"), hud = find(".delivery-hud"), controls = find(".delivery-controls");
  const card = find(".delivery-card"), action = find("[data-action]"), pause = find("[data-pause]");
  const brake = find("[data-brake]"), drop = find("[data-drop]"), status = find("[data-status]");
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const hand = { x: 90, y: 120 };
  let level = 0, delivered = 0, lives = 3, camera = 0, speed = 0, phase = "intro";
  let rooftops = [], particles = [], gift = null, serial = 0, frame = 0, last = 0;
  let keyBrake = false, touchBrake = false, muted = false, audio, width;
  const settings = () => adventDeliveryLevels[level];

  function resize() {
    width = Math.max(510, Math.min(1000, stage.clientWidth));
    scene.setAttribute("viewBox", `0 0 ${width} 440`);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();

  function element(tag, parent, attrs) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent.append(node);
    return node;
  }
  function picture(name, parent, x, y, w, h) {
    return element("image", parent, { href: root + name + ".webp", x, y, width: w, height: h, preserveAspectRatio: "none" });
  }
  function updateHud() {
    find("[data-level]").textContent = `Nivell ${level + 1}/3 · ${settings().title}`;
    find("[data-score]").textContent = `Regals entregats: ${delivered} / ${settings().goal}`;
    const hearts = find("[data-lives]");
    hearts.textContent = "♥".repeat(lives) + "♡".repeat(3 - lives);
    hearts.setAttribute("aria-label", `${lives} de 3 vides`);
  }
  function sound(high, low) {
    if (muted || !audio || audio.state !== "running") return;
    const t = audio.currentTime;
    for (const [i, hz] of [high, low].entries()) {
      const bell = audio.createOscillator(), gain = audio.createGain(), start = t + i * .12;
      bell.frequency.value = hz;
      gain.gain.setValueAtTime(.08, start);
      gain.gain.exponentialRampToValueAtTime(.001, start + .29);
      bell.connect(gain).connect(audio.destination);
      bell.start(start);
      bell.stop(start + .3);
    }
  }
  function enableAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!muted && Audio) {
      try { audio ||= new Audio(); audio.resume().catch(() => {}); } catch { /* Optional audio */ }
    }
  }
  function brakeState() { brake.setAttribute("aria-pressed", String(keyBrake || touchBrake)); }
  function dialog(state, heading, text, label, next) {
    phase = state;
    cancelAnimationFrame(frame);
    keyBrake = touchBrake = false;
    brakeState();
    scene.setAttribute("hidden", "");
    controls.hidden = true;
    pause.disabled = true;
    card.hidden = false;
    find(".delivery-cover").hidden = state !== "intro";
    find(".delivery-guide").hidden = state !== "intro";
    find("h3").textContent = heading;
    find("[data-message]").textContent = text;
    action.textContent = label;
    action.onclick = next;
    action.focus({ preventScroll: true });
  }
  function resume() {
    enableAudio();
    phase = "playing";
    if (document.activeElement === action) action.blur();
    card.hidden = true;
    scene.removeAttribute("hidden");
    hud.hidden = controls.hidden = false;
    pause.disabled = false;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function start() {
    const config = settings();
    camera = serial = delivered = 0;
    lives = 3;
    speed = config.speed;
    gift = null;
    rooftops = [];
    particles = [];
    for (const group of ["houses", "gifts", "fx"]) find(`[data-${group}]`).replaceChildren();
    status.textContent = "";
    updateHud();
    resume();
  }
  function halt() {
    if (phase === "playing") dialog("pause", "Pausa", "El trineu t’espera.", "Continua", resume);
  }
  function addHouse(x) {
    const y = [285, 307, 271][serial % 3], w = settings().width;
    const group = element("g", find("[data-houses]"), {});
    picture(houses[serial++ % 3], group, -123, y + 12, 246, 202);
    picture("xemeneia", group, -w / 2, y - 10, w, 52);
    rooftops.push({ x, y, w, group, filled: false });
  }
  function release() {
    if (phase !== "playing" || gift) return;
    const node = picture(gifts[Math.floor(Math.random() * gifts.length)], find("[data-gifts]"), -12, -24, 24, 24);
    gift = { x: camera + hand.x, y: hand.y, vx: speed * .74, vy: 12, node };
    node.setAttribute("transform", `translate(${hand.x} ${hand.y})`);
    status.textContent = "";
  }
  function sparkle(x, y, success) {
    for (let i = 0; i < (success ? 16 : 8); i++) {
      const angle = Math.random() * Math.PI * 2;
      const node = element("circle", find("[data-fx]"), {r: 2 + Math.random() * 3, fill: success && i % 2 ? "#ffe090" : "#eefaff"});
      particles.push({x, y, vx: Math.cos(angle) * 55, vy: Math.sin(angle) * 52 - 22, life: .7, node});
    }
  }
  function result(house) {
    sparkle(gift.x, gift.y, !!house);
    gift.node.remove();
    gift = null;
    if (house) {
      house.filled = true;
      // Leave a parcel visible in the mouth of a chimney that has received its gift.
      picture("regal-verd", house.group, -12, house.y - 20, 24, 22);
      delivered++;
      status.textContent = "Regal entregat!";
      sound(659, 988);
    } else {
      lives--;
      status.textContent = "El regal ha caigut fora. Prova la xemeneia següent!";
      sound(330, 220);
    }
    updateHud();
    if (!lives) dialog("retry", "Ho tornem a provar?", "Torna a començar aquest nivell amb tres vides.", "Repeteix el nivell", start);
    if (delivered === settings().goal) {
      if (level === adventDeliveryLevels.length - 1) {
        phase = "won";
        onComplete();
      } else {
        dialog("next", `Nivell ${level + 1} superat!`, "Torna a carregar el trineu i recupera les tres vides.", "Nivell següent", () => { level++; start(); });
      }
    }
  }
  function moveGift(dt) {
    const prevY = gift.y, prevX = gift.x;
    gift.x += gift.vx * dt;
    gift.y += gift.vy * dt + 235 * dt * dt;
    gift.vy += 470 * dt;
    gift.node.setAttribute("transform", `translate(${gift.x - camera} ${gift.y})`);
    for (const house of rooftops) {
      if (prevY > house.y || gift.y < house.y) continue;
      const crossingX = prevX + (gift.x - prevX) * (house.y - prevY) / (gift.y - prevY);
      const offset = Math.abs(crossingX - house.x);
      if (offset <= house.w / 2) {
        result(!house.filled && offset + 10 <= house.w * .44 ? house : null);
        return;
      }
    }
    if (gift.y > 419 || rooftops.some(h => gift.y >= h.y + 35 && Math.abs(gift.x - h.x) < 70)) result(null);
  }
  function tick(now) {
    if (phase !== "playing") return;
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
    last = now;
    const targetSpeed = settings().speed * (keyBrake || touchBrake ? .36 : 1);
    speed += (targetSpeed - speed) * (1 - Math.exp(-3 * dt));
    camera += speed * dt;
    if (!rooftops.length) addHouse(350);
    while (rooftops.at(-1).x < camera + width + 140) addHouse(rooftops.at(-1).x + 310);
    if (rooftops[0].x < camera - 150) rooftops.shift().group.remove();
    for (const h of rooftops) h.group.setAttribute("transform", `translate(${h.x - camera} 0)`);
    if (gift) moveGift(dt);
    if (phase !== "playing") return;
    for (const p of particles) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 65 * dt;
      p.node.setAttribute("cx", p.x - camera);
      p.node.setAttribute("cy", p.y);
      p.node.setAttribute("opacity", Math.max(0, p.life / .7));
      if (p.life <= 0) p.node.remove();
    }
    particles = particles.filter(p => p.life > 0);
    frame = requestAnimationFrame(tick);
  }
  find("[data-back]").onclick = onExit;
  find("[data-sound]").onclick = event => {
    muted = !muted;
    if (muted && audio) audio.suspend().catch(() => {});
    else enableAudio();
    event.currentTarget.textContent = muted ? "Activa el so" : "Silencia el so";
    event.currentTarget.setAttribute("aria-pressed", String(muted));
  };
  pause.onclick = halt;
  drop.onclick = release;
  brake.onpointerdown = event => {
    if (phase !== "playing") return;
    brake.setPointerCapture(event.pointerId);
    touchBrake = true;
    brakeState();
  };
  brake.onlostpointercapture = () => { touchBrake = false; brakeState(); };
  window.addEventListener("keydown", event => {
    if (phase !== "playing" || !["ArrowLeft", "ArrowDown", "Space"].includes(event.code)) return;
    if (event.code === "Space" && event.target.closest?.("button") && event.target !== drop) return;
    event.preventDefault();
    if (event.code === "ArrowLeft") { keyBrake = true; brakeState(); }
    else if (!event.repeat) release();
  }, options);
  window.addEventListener("keyup", event => {
    if (event.code === "ArrowLeft") { keyBrake = false; brakeState(); }
  }, options);
  window.addEventListener("blur", halt, options);
  document.addEventListener("visibilitychange", () => { if (document.hidden) halt(); }, options);
  dialog("intro", "Missió Repartir el Nadal", "Ajuda el Hulk Pare Noel i el Capibara Ren a repartir els regals! Frena el trineu, calcula el moment i llança els regals dins de les xemeneies.", "Comencem!", start);
  return () => {
    phase = "closed";
    cancelAnimationFrame(frame);
    controller.abort();
    observer.disconnect();
    if (audio) audio.close().catch(() => {});
    stage.replaceChildren();
  };
}
