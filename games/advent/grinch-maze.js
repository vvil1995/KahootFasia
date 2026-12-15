"use strict";

function playAdventGrinchMaze(stage, onExit, onComplete) {
  const root = "assets/advent/day-15/";
  const paths = {
    player: root + "grinch.webp", wall: root + "mur.webp", floor: root + "neu.webp",
    cane: root + "caramel.webp", magic: root + "magia.webp", snowDetail: root + "detall-neu.webp",
  };
  paths.elf0 = "assets/advent/day-10/gat-elf.webp";
  paths.elf1 = root + "panda-elf.webp";
  ["vermell", "blau", "verd"].forEach((color, i) => { paths["gift" + i] = root + "regal-" + color + ".webp"; });
  stage.innerHTML = `
    <header class="advent-tree-header"><button class="btn secondary" data-back>← Calendari</button>
    <h2>El Grinch contra el Nadal</h2><button class="btn secondary" data-sound aria-pressed="false">Silencia el so</button>
    <button class="btn" data-pause disabled>Pausa</button></header>
    <section class="grinch-card"><img class="grinch-cover" src="${root}portada.webp" alt="L’Os Polar Grinch s’amaga dels elfs entre els murs de neu.">
      <h3></h3><p data-message></p><div class="grinch-guide">
      <span><img src="${paths.gift0}" alt="">Recull els regals</span><span><img src="${paths.elf0}" alt=""><img src="${paths.elf1}" alt="">Esquiva el Gat Elf i el Panda Elf</span>
      <span><img src="${paths.cane}" alt="">5 segons de màgia</span>
      <p>Mou-te amb les fletxes del teclat o toca les fletxes de la pantalla.</p></div><button class="btn" data-action></button></section>
    <section class="grinch-play" hidden><div class="grinch-hud"><strong data-level></strong><span data-gifts></span><span data-lives role="img"></span>
      <label>Màgia <progress max="5" value="0"></progress> <span data-power></span></label></div>
      <canvas tabindex="0" aria-label="Laberint nevat. Mou el Grinch amb les fletxes."></canvas>
      <div class="grinch-pad" aria-label="Controls de moviment">
      ${["Amunt","Dreta","Avall","Esquerra"].map((s,i)=>`<button class="btn secondary" aria-label="${s}" data-dir="${i}">${["↑","→","↓","←"][i]}</button>`).join("")}</div></section>`;
  const find = s => stage.querySelector(s), canvas = find("canvas"), ctx = canvas.getContext("2d");
  const action = find("[data-action]"), pause = find("[data-pause]"), hud = find(".grinch-hud");
  const images = {}, tile = 56, background = document.createElement("canvas");
  const events = new AbortController();
  let level = 0, maze, phase, frame, last, audio, muted = false, disposed = false;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function enableAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!muted && Audio) {
      try { audio ||= new Audio(); audio.resume().catch(() => {}); } catch { /* Optional audio */ }
    }
  }
  function sound(kind) {
    if (muted || audio?.state !== "running") return;
    const notes = { gift:[740,980], cane:[523,659,784], hit:[243,164], won:[523,659,784,1047], capture:[880,1175] };
    notes[kind].forEach((hz,i) => {
      const bell = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime + i * .085;
      bell.frequency.value = hz; gain.gain.setValueAtTime(.055,t); gain.gain.exponentialRampToValueAtTime(.001,t+.19);
      bell.connect(gain).connect(audio.destination); bell.start(t); bell.stop(t+.2);
    });
  }
  function dialog(state,title,text,label,next) {
    phase = state;
    cancelAnimationFrame(frame);
    find(".grinch-card").hidden = false;
    find(".grinch-play").hidden = true;
    find(".grinch-cover").hidden = find(".grinch-guide").hidden = state !== "intro";
    find("h3").textContent = title;
    find("[data-message]").textContent = text;
    action.disabled = false;
    action.textContent = label;
    action.onclick = next;
    action.focus({preventScroll:true});
    pause.disabled = true;
  }
  function start() {
    maze = createGrinchMaze(level);
    canvas.width = background.width = maze.width * tile;
    canvas.height = background.height = maze.rows.length * tile;
    const bg = background.getContext("2d");
    maze.rows.forEach((row,y) => [...row].forEach((c,x) => {
      bg.drawImage(c === "#" ? images.wall : images.floor, x*tile,y*tile,tile,tile);
      if (c === " " && (x*7+y*13)%6 === 0) {
        bg.globalAlpha = .68;
        bg.drawImage(images.snowDetail,x*tile+8,y*tile+8,tile-16,tile-16);
        bg.globalAlpha = 1;
      }
    }));
    resume();
  }
  function resume() {
    phase = "playing";
    find(".grinch-card").hidden = true;
    find(".grinch-play").hidden = false;
    pause.disabled = false;
    canvas.focus({preventScroll:true});
    enableAudio();
    last = performance.now();
    draw();
    frame = requestAnimationFrame(tick);
  }
  function draw() {
    const { state, width } = maze, { power } = state;
    ctx.drawImage(background,0,0);
    function sprite(image,x,y,size) {
      const scale = size*tile / Math.max(image.naturalWidth,image.naturalHeight);
      const w = image.naturalWidth*scale, h = image.naturalHeight*scale;
      ctx.drawImage(image,(x+.5)*tile-w/2,(y+.5)*tile-h/2,w,h);
    }
    for (const cell of maze.gifts) sprite(images["gift"+(cell%3)],cell%width,Math.floor(cell/width),.57);
    for (const cell of maze.canes) sprite(images.cane,cell%width,Math.floor(cell/width),.8);
    state.elves.forEach((elf,i) => {
      if (elf.captured && elf.wait > 0) return;
      const {x,y} = maze.position(elf);
      ctx.globalAlpha = power > 0 ? .64 : 1;
      sprite(images["elf"+(i % 2)],x,y,.98);
      ctx.globalAlpha = 1;
    });
    const {x,y} = maze.position(state.player);
    if (power > 0) {
      ctx.globalAlpha = power <= 1.5 && !reducedMotion.matches ? .48+.52*Math.abs(Math.sin(power*13)) : 1;
      sprite(images.magic,x,y,1.42);
      ctx.globalAlpha = 1;
    }
    sprite(images.player,x,y,1);
    const set = (selector,text) => { const el=find(selector); if (el.textContent!==text) el.textContent=text; };
    set("[data-level]",`Nivell ${level+1}/3`);
    set("[data-gifts]",`Regals: ${maze.total-maze.gifts.size} / ${maze.total}`);
    set("[data-lives]","♥".repeat(state.lives)+"♡".repeat(3-state.lives));
    find("[data-lives]").setAttribute("aria-label",`${state.lives} de 3 vides`);
    find("progress").value = power;
    set("[data-power]",Math.ceil(power)+" s");
    hud.classList.toggle("ending",power>0 && power<=1.5);
  }
  function tick(now) {
    if (phase !== "playing") return;
    maze.step(Math.max(0,Math.min(.04,(now-last)/1000)),sound);
    last = now;
    draw();
    switch (maze.state.outcome) {
      case "won":
        if (level===2) { onComplete(); return; }
        dialog("next",`Nivell ${level+1} superat!`,"Tens tres vides per explorar el proper laberint.","Nivell següent",()=>{level++;start();}); return;
      case "hit":
        dialog("life","Un elf t’ha atrapat!",`Et queden ${maze.state.lives} vides. Conserves els regals recollits.`,"Continua",()=>{maze.reset();resume();}); return;
      case "retry":
        dialog("retry","Ho tornem a provar?","Comença aquest nivell amb tres vides noves.","Repeteix el nivell",start); return;
    }
    frame = requestAnimationFrame(tick);
  }
  function pauseGame() {
    if (phase==="playing") dialog("paused","Pausa","El laberint t’espera.","Continua",resume);
  }
  find("[data-back]").onclick = onExit;
  pause.onclick = pauseGame;
  find("[data-sound]").onclick = event => {
    muted = !muted;
    if (muted && audio) audio.suspend().catch(()=>{}); else enableAudio();
    event.currentTarget.setAttribute("aria-pressed",String(muted));
    event.currentTarget.textContent=muted?"Activa el so":"Silencia el so";
  };
  window.addEventListener("keydown",event=>{
    const dir=["ArrowUp","ArrowRight","ArrowDown","ArrowLeft"].indexOf(event.key);
    if(phase==="playing" && dir>=0) { event.preventDefault(); maze.steer(dir); }
    if(event.key==="Escape" && phase==="playing") { event.preventDefault(); pauseGame(); }
  },{signal:events.signal});
  for (const btn of stage.querySelectorAll("[data-dir]")) {
    const steer = () => { if (phase === "playing") maze.steer(Number(btn.dataset.dir)); };
    btn.onpointerdown = steer;
    btn.onclick = steer;
  }
  window.addEventListener("blur",pauseGame,{signal:events.signal});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseGame();},{signal:events.signal});
  dialog("intro","El Grinch contra el Nadal","Ajuda el Grinch a robar tots els regals de Nadal! Esquiva els elfs i recull els bastons de caramel màgics per poder atrapar-los durant uns segons.","Comencem!",async()=>{
    action.disabled=true;
    enableAudio();
    try {
      await Promise.all(Object.entries(paths).map(async ([name,src])=>{
        const img=new Image(); img.src=src; await img.decode(); images[name]=img;
      }));
      if (!disposed) start();
    } catch { if (!disposed) {action.disabled=false;action.textContent="Torna a carregar les imatges";} }
  });
  return () => {
    disposed=true; phase="closed"; cancelAnimationFrame(frame); events.abort();
    if (audio) {
      const closeAudio = () => audio.close().catch(() => {});
      if (level === 2 && maze?.state.outcome === "won") window.setTimeout(closeAudio, 480);
      else closeAudio();
    }
    stage.replaceChildren();
  };
}
