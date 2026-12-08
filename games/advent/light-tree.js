"use strict";

const adventLightNotes = [
  ["Vermella", "Do", "#ff4b62", 261.63, 48, 23],
  ["Blava", "Re", "#4dc4ff", 293.66, 34, 41],
  ["Verda", "Mi", "#62ef92", 329.63, 65, 49],
  ["Groga", "Sol", "#ffe072", 392, 29, 68],
  ["Lila", "La", "#d9a1ff", 440, 65, 75],
];

function adventLightSequence(length, previous = []) {
  const values = Array.from({ length }, () => Math.floor(Math.random() * adventLightNotes.length));
  if (values.every((value, index) => value === previous[index])) {
    values[length - 1] = (values[length - 1] + 1) % adventLightNotes.length;
  }
  return values;
}

function playAdventLights(stage, reward, onComplete, onExit, onReplay) {
  stage.innerHTML = `
    <header class="advent-tree-header">
      <button type="button" class="btn secondary" data-back>← Calendari</button>
      <h2 tabindex="-1">Il·luminem el Nadal!</h2>
      <button type="button" class="btn secondary" data-mute aria-pressed="false">Silencia el so</button>
    </header>
    <div class="advent-tree-instruction">
      <div>
        <p data-intro>Ja hem recollit les decoracions i hem muntat l'arbre de Nadal, però encara ens falta una cosa: encendre les llums! Memoritza les seqüències de colors i ajuda'ns a il·luminar el Nadal de Fàsia Verse!</p>
        <p data-status role="status"></p>
      </div>
      <button type="button" class="btn" data-action>Comencem!</button>
      <button type="button" class="btn secondary" data-repeat hidden>Torna a veure la seqüència</button>
    </div>
    <ol class="advent-light-progress" aria-label="Progrés dels nivells"></ol>
    <div class="advent-light-scene">
      <div class="advent-light-tree">
        <img class="advent-light-fir" src="assets/advent/day-4/arbre.webp" alt="Arbre de Nadal decorat">
      </div>
      <div class="advent-light-snow" aria-hidden="true"></div>
    </div>
    <div class="advent-light-reward hidden">
      <img alt="">
      <p data-reward-status role="status"></p>
      <button type="button" class="btn secondary" data-retry hidden>Torna a desar el premi</button>
      <button type="button" class="btn secondary" data-replay disabled>Torna a jugar</button>
    </div>`;
  const find = selector => stage.querySelector(selector);
  const tree = find(".advent-light-tree");
  const scene = find(".advent-light-scene");
  const status = find("[data-status]");
  const action = find("[data-action]");
  const repeat = find("[data-repeat]");
  const mute = find("[data-mute]");
  const progress = find(".advent-light-progress");
  const rewardPanel = find(".advent-light-reward");
  const retry = find("[data-retry]");
  const replay = find("[data-replay]");
  const rewardStatus = find("[data-reward-status]");
  const bulbs = [];
  const levels = [];
  const timers = new Set();
  let completed = 0;
  let entered = 0;
  let sequence = [];
  let phase = "intro";
  let flashing = null;
  let muted = false;
  let disposed = false;
  let audio, volume, flashTimer;

  function addOrnament(id, x, y) {
    const img = document.createElement("img");
    img.className = "advent-light-ornament";
    img.src = `${adventCatchRoot}decoracions/${id}.webp`;
    img.alt = "";
    img.style.left = x + "%";
    img.style.top = y + "%";
    tree.append(img);
    return img;
  }

  const star = addOrnament("estrella", 50, 1);
  star.classList.add("advent-light-star");
  const ornamentPositions = [[54,31],[43,47],[58,58],[27,61],[78,64],[43,75],[16,80],[82,81]];
  adventOrnaments.filter(id => id !== "estrella").concat("bola_vermella").forEach((id, i) => {
    addOrnament(id, ...ornamentPositions[i]);
  });

  for (let index = 0; index < 5; index++) {
    const marker = document.createElement("li");
    marker.textContent = index + 1;
    progress.append(marker);
    const garland = document.createElement("div");
    garland.className = "advent-light-garland";
    garland.setAttribute("aria-hidden", "true");
    for (let point = 0; point <= 10; point++) {
      const spark = document.createElement("i");
      const side = point / 5 - 1;
      spark.style.left = 50 + side * (11 + index * 6) + "%";
      spark.style.top = 27 + index * 13 + (1 - side * side) * 4 + "%";
      garland.append(spark);
    }
    tree.append(garland);
    levels.push({ marker, garland });
  }

  adventLightNotes.forEach(([color, note, shade, , x, y], index) => {
    const bulb = document.createElement("button");
    bulb.type = "button";
    bulb.className = "advent-light-bulb";
    bulb.textContent = note;
    bulb.setAttribute("aria-label", `${color}, ${note}`);
    bulb.style.setProperty("--bulb-color", shade);
    bulb.style.left = x + "%";
    bulb.style.top = y + "%";
    bulb.onclick = () => answer(index);
    tree.append(bulb);
    bulbs.push(bulb);
  });

  function later(callback, ms) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (!disposed) callback();
    }, ms);
    timers.add(timer);
    return timer;
  }

  function enableAudio() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio || muted) return;
      if (!audio) {
        audio = new Audio();
        volume = audio.createGain();
        volume.connect(audio.destination);
      }
      audio.resume().catch(() => {});
    } catch { /* The lights still work without sound. */ }
  }

  function note(index, delay = 0, duration = .25) {
    if (muted || !audio || audio.state !== "running") return;
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    const time = audio.currentTime + delay;
    oscillator.type = "triangle";
    oscillator.frequency.value = adventLightNotes[index][3];
    envelope.gain.setValueAtTime(.001, time);
    envelope.gain.exponentialRampToValueAtTime(.16, time + .025);
    envelope.gain.exponentialRampToValueAtTime(.001, time + duration);
    oscillator.connect(envelope).connect(volume);
    oscillator.start(time);
    oscillator.stop(time + duration);
  }

  function light(index) {
    if (flashing !== null) bulbs[flashing].classList.remove("lit");
    clearTimeout(flashTimer);
    timers.delete(flashTimer);
    flashing = index;
    if (index === null) return;
    bulbs[index].classList.add("lit");
    note(index);
    flashTimer = later(() => light(null), 420);
  }

  function render() {
    bulbs.forEach(bulb => { bulb.disabled = phase !== "answer"; });
    repeat.hidden = phase !== "answer";
    repeat.disabled = entered !== 0;
    action.hidden = phase !== "intro" && phase !== "next" && phase !== "retry";
    action.textContent = { intro: "Comencem!", next: "Nivell següent", retry: "Repeteix el nivell" }[phase] || "";
    levels.forEach(({ marker, garland }, index) => {
      const won = index < completed;
      const active = index === completed && phase !== "intro";
      marker.classList.toggle("won", won);
      marker.classList.toggle("current", active);
      marker.setAttribute("aria-label", `Nivell ${index + 1}${won ? ", superat" : active ? ", en curs" : ""}`);
      garland.classList.toggle("lit", won);
    });
  }

  function showSequence(regenerate) {
    if (phase === "show" || phase === "finished") return;
    enableAudio();
    if (regenerate) sequence = adventLightSequence(completed + 2, sequence);
    phase = "show";
    entered = 0;
    light(null);
    status.textContent = `Nivell ${completed + 1}/5 · Mira i escolta la seqüència.`;
    render();
    let step = 0;
    function next() {
      if (step === sequence.length) {
        phase = "answer";
        status.textContent = `Nivell ${completed + 1}/5 · Ara et toca. Repeteix la seqüència.`;
        render();
        bulbs[0].focus({ preventScroll: true });
        return;
      }
      light(sequence[step++]);
      later(next, 700);
    }
    later(next, 420);
  }

  function answer(index) {
    if (phase !== "answer") return;
    enableAudio();
    light(index);
    if (index !== sequence[entered]) {
      phase = "retry";
      status.textContent = `Torna-ho a provar! Repeteixes el nivell ${completed + 1}.`;
      render();
      action.focus({ preventScroll: true });
      return;
    }
    entered++;
    repeat.disabled = true;
    if (entered !== sequence.length) return;
    completed++;
    if (completed < 5) {
      phase = "next";
      status.textContent = `Nivell ${completed} superat! Has encès una garlanda.`;
      render();
      action.focus({ preventScroll: true });
      return;
    }
    phase = "finished";
    render();
    scene.classList.add("celebrate");
    star.classList.add("lit");
    status.textContent = "Ho has aconseguit! Gràcies a tu, l'arbre de Fàsia Verse brilla més que mai!";
    rewardPanel.classList.remove("hidden");
    const avatar = rewardPanel.querySelector("img");
    avatar.src = reward.image;
    avatar.alt = reward.name;
    [2,2,2,2,2,2,2,3,0,1,2].forEach((pitch, beat) => note(pitch, .48 + beat * .17, .15));
    save();
  }

  async function save() {
    retry.hidden = true;
    rewardStatus.textContent = "Estem desant la recompensa…";
    try {
      await onComplete();
      if (disposed) return;
      rewardStatus.textContent = `${reward.name} desbloquejat!`;
      replay.disabled = false;
      replay.focus({ preventScroll: true });
    } catch (error) {
      if (disposed) return;
      console.error("Fàsia Advent", error);
      rewardStatus.textContent = "Encara no hem pogut desar la recompensa.";
      retry.hidden = false;
      retry.focus({ preventScroll: true });
    }
  }

  mute.onclick = () => {
    muted = !muted;
    if (volume) volume.gain.value = muted ? 0 : 1;
    if (!muted) enableAudio();
    mute.setAttribute("aria-pressed", String(muted));
    mute.textContent = muted ? "Activa el so" : "Silencia el so";
  };
  action.onclick = () => {
    find("[data-intro]").hidden = true;
    showSequence(true);
  };
  repeat.onclick = () => { if (phase === "answer" && entered === 0) showSequence(false); };
  retry.onclick = save;
  replay.onclick = onReplay;
  find("[data-back]").onclick = onExit;
  find("h2").focus({ preventScroll: true });
  render();
  return () => {
    disposed = true;
    for (const timer of timers) clearTimeout(timer);
    if (audio) audio.close().catch(() => {});
    stage.replaceChildren();
  };
}
