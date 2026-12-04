"use strict";

function playAdventTree(stage, onComplete, onExit, onReplay) {
  const title = "Decorem l’arbre de Nadal";
  const introduction = "Ahir vam ajudar el Hulk Pare Noel i el Gat Elf a recuperar les decoracions. Ara ja tenim tot el que necessitem per decorar l'arbre de Nadal de Fàsia Verse. Ens ajudes?";
  const celebration = "Quin arbre més bonic! Gràcies a tu, el Nadal ha arribat a Fàsia Verse!";
  const names = new Map([
    ["bola_vermella", "boles vermelles"], ["bola_blava", "boles blaves"],
    ["bola_daurada", "boles daurades"], ["campana", "campanes"],
    ["bola_verda", "ornaments verds"], ["basto_caramel", "bastons de caramel"],
    ["ornament_lila", "ornaments liles"], ["estrella", "estrella"],
  ]);
  const ornamentSrc = id => `${adventCatchRoot}decoracions/${id}.webp`;
  const requests = Array.from(names.keys(), id => ({ id, total: id === "estrella" ? 1 : 2 + Math.floor(Math.random() * 3) }));
  stage.innerHTML = `
    <header class="advent-tree-header">
      <button type="button" class="btn secondary" data-back>← Calendari</button>
      <h2 tabindex="-1">${title}</h2>
    </header>
    <div class="advent-tree-instruction">
      <img alt="" hidden>
      <div><p data-instruction aria-live="polite">${introduction}</p><p data-feedback role="status"></p></div>
      <strong data-count hidden></strong>
      <button class="btn" type="button" data-start disabled>Comencem!</button>
    </div>
    <div class="advent-tree-workspace">
      <div class="advent-tree-palette" data-palette-left role="group" aria-label="Ornaments"></div>
      <canvas tabindex="0" width="1200" height="720" aria-label="Arbre de Nadal. Selecciona un ornament i toca l'arbre. Amb teclat, mou el punt amb les fletxes i col·loca amb Retorn."></canvas>
      <div class="advent-tree-palette" data-palette-right role="group" aria-label="Més ornaments"></div>
    </div>
    <div class="advent-tree-actions" data-free hidden>
      <button class="btn secondary" type="button" data-remove disabled>Elimina la selecció</button>
      <button class="btn secondary" type="button" data-lights aria-pressed="false">Encén els llums</button>
      <button class="btn" type="button" data-finish>Acabar el meu arbre</button>
    </div>
    <div class="advent-tree-actions" data-finished hidden>
      <button class="btn" type="button" data-download>Descarrega la imatge</button>
      <button class="btn secondary" type="button" data-retry hidden>Torna a desar el premi</button>
      <button class="btn secondary" type="button" data-replay disabled>Torna a jugar</button>
    </div>`;
  const find = selector => stage.querySelector(selector);
  const canvas = find("canvas");
  const ctx = canvas.getContext("2d");
  const instruction = find("[data-instruction]");
  const feedback = find("[data-feedback]");
  const count = find("[data-count]");
  const icon = find(".advent-tree-instruction img");
  const remove = find("[data-remove]");
  const start = find("[data-start]");
  const controller = new AbortController();
  const { signal } = controller;
  const images = {};
  const ornaments = [];
  const palette = [];
  let phase = "intro";
  let request = 0, progress = 0, frame = 0;
  let lit = false, artReady = false;
  let selectedType = null, selectedPiece = null, drag = null, cursor = null;
  let tree, foliage;
  let bulbs = [];
  const snow = Array.from({ length: 60 }, () => ({
    x: Math.random() * canvas.width, y: Math.random() * canvas.height,
    size: 1 + Math.random() * 3, speed: 20 + Math.random() * 48,
  }));

  for (const [index, id] of Array.from(names.keys()).entries()) {
    const button = document.createElement("button");
    button.type = "button";
    button.disabled = true;
    button.dataset.ornament = id;
    button.setAttribute("aria-label", names.get(id));
    button.setAttribute("aria-pressed", "false");
    const img = document.createElement("img");
    img.src = ornamentSrc(id);
    img.alt = "";
    button.append(img);
    find(index < 4 ? "[data-palette-left]" : "[data-palette-right]").append(button);
    palette.push(button);
    button.addEventListener("click", event => {
      if (event.detail === 0 && selectType(id)) canvas.focus({ preventScroll: true });
    }, { signal });
    button.addEventListener("pointerdown", event => {
      if (event.button !== 0 || !selectType(id)) return;
      beginDrag(event, button, { id });
    }, { signal });
  }

  function loadArt() {
    start.disabled = true;
    const paths = Object.fromEntries(Array.from(names.keys(), id => [id, ornamentSrc(id)]));
    Object.assign(paths, {
      tree: "assets/advent/day-4/arbre.webp",
      background: adventCatchRoot + "fons/fons_nadal.webp",
      hulk: adventCatchRoot + "personatges/hulk_pare_noel.webp",
      elf: adventCatchRoot + "personatges/gat_elf.webp",
    });
    Promise.all(Object.entries(paths).map(async ([name, path]) => {
      const image = new Image();
      image.src = path;
      await image.decode();
      images[name] = image;
    })).then(() => {
      if (signal.aborted) return;
      tree = { height: 585, width: 585 * images.tree.width / images.tree.height, y: 76 };
      tree.x = (canvas.width - tree.width) / 2;
      const mask = document.createElement("canvas");
      mask.width = images.tree.width;
      mask.height = images.tree.height;
      const maskCtx = mask.getContext("2d");
      maskCtx.drawImage(images.tree, 0, 0);
      foliage = maskCtx.getImageData(0, 0, mask.width, mask.height);
      for (let y = tree.y + 98; y < tree.y + tree.height * .89; y += 32) {
        for (let x = tree.x + 14; x < tree.x + tree.width; x += 42) {
          const bx = x + Math.random() * 15, by = y + Math.random() * 12;
          if (onTree({ x: bx, y: by })) bulbs.push({ x: bx, y: by });
        }
      }
      artReady = true;
      start.textContent = "Comencem!";
      start.disabled = false;
      start.onclick = begin;
      feedback.textContent = "";
      draw();
    }).catch(error => {
      if (signal.aborted) return;
      console.error("Fàsia Advent", error);
      feedback.textContent = "No s’han pogut carregar les imatges.";
      start.textContent = "Torna-ho a provar";
      start.disabled = false;
      start.onclick = loadArt;
    });
  }

  function onTree({ x, y }) {
    const mx = Math.floor((x - tree.x) / tree.width * foliage.width);
    const my = Math.floor((y - tree.y) / tree.height * foliage.height);
    return mx >= 0 && mx < foliage.width && my >= 0 && my < foliage.height * .93 &&
      foliage.data[(my * foliage.width + mx) * 4 + 3] > 170;
  }

  function drawImage(image, x, y, size) {
    const scale = size / Math.max(image.width, image.height);
    const w = image.width * scale, h = image.height * scale;
    ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
  }

  function draw(time = 0, exporting = false) {
    if (!artReady) return;
    ctx.drawImage(images.background, 0, 0, canvas.width, canvas.height);
    ctx.drawImage(images.tree, tree.x, tree.y, tree.width, tree.height);
    if (lit) bulbs.forEach(({ x, y }, index) => {
      ctx.fillStyle = ["#ffe396", "#fff5c3", "#ffa05c"][index % 3];
      ctx.shadowColor = "#ffc244";
      ctx.shadowBlur = 13;
      ctx.globalAlpha = .82 + .18 * Math.sin(time / 330 + index);
      ctx.beginPath();
      ctx.arc(x, y, 3.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    for (const piece of ornaments) {
      if (piece === drag?.piece && drag.moved) continue;
      drawImage(images[piece.id], piece.x, piece.y, piece.id === "estrella" ? 83 : 53);
      if (piece === selectedPiece && !exporting && phase === "free") drawRing(piece, 34);
    }
    if (drag?.moved) {
      ctx.globalAlpha = .8;
      drawImage(images[drag.id], drag.point.x, drag.point.y, drag.id === "estrella" ? 83 : 53);
      ctx.globalAlpha = 1;
    } else if (cursor && !exporting) drawRing(cursor, 12);

    if (phase === "finished") {
      drawImage(images.hulk, 212, 546 - Math.abs(Math.sin(time / 330)) * 8, 305);
      drawImage(images.elf, 988, 546 - Math.abs(Math.sin(time / 360)) * 7, 296);
      snow.forEach(({ x, y, size, speed }, index) => {
        const gold = index % 5 === 0;
        ctx.fillStyle = gold ? "#ffe39b" : "#ffffff";
        ctx.globalAlpha = gold ? .55 + .35 * Math.sin(index + time / 320) : .74;
        ctx.beginPath();
        ctx.arc(x, (y + time / 1000 * speed) % canvas.height, size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
  }

  function drawRing({ x, y }, radius) {
    ctx.strokeStyle = "#fff4df";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  function begin() {
    phase = "guided";
    start.hidden = true;
    for (const button of palette) button.disabled = false;
    updateInstruction();
    canvas.focus({ preventScroll: true });
  }

  function updateInstruction() {
    const step = requests[request];
    if (!step) {
      phase = "free";
      icon.hidden = count.hidden = true;
      instruction.textContent = "Ara fes-lo teu! Afegeix ornaments, mou-los o elimina’ls. Si vols, encén els llums.";
      find("[data-free]").hidden = false;
      return;
    }
    icon.hidden = count.hidden = false;
    icon.src = ornamentSrc(step.id);
    instruction.textContent = step.id === "estrella" ? "Col·loca l’estrella a la part superior de l’arbre."
      : `Col·loca ${step.total} ${names.get(step.id)}.`;
    count.textContent = `${progress} / ${step.total} · Pas ${request + 1}/${requests.length}`;
    count.setAttribute("aria-label", `${progress} de ${step.total}. Pas ${request + 1} de ${requests.length}.`);
  }

  function selection(type = null, piece = null) {
    selectedType = type;
    selectedPiece = piece;
    for (const button of palette) button.setAttribute("aria-pressed", String(button.dataset.ornament === type));
    remove.disabled = !piece;
  }

  function warn(text) {
    feedback.textContent = text;
    return false;
  }

  function selectType(id) {
    if (phase !== "guided" && phase !== "free") return false;
    if (phase === "guided" && requests[request].id !== id) {
      return warn("Per aquest pas, tria l’ornament de la instrucció.");
    }
    feedback.textContent = "";
    selection(id);
    draw();
    return true;
  }

  function place(id, point, piece) {
    if (phase === "guided" && requests[request].id !== id) return false;
    const starStep = phase === "guided" && id === "estrella";
    if (starStep && Math.abs(point.x - canvas.width / 2) <= 68 && point.y >= 28 && point.y <= tree.y + 105) {
      point = { x: canvas.width / 2, y: tree.y + 3 };
    } else if (starStep || (!onTree(point) && !(id === "estrella" &&
        Math.abs(point.x - canvas.width / 2) <= 40 && Math.abs(point.y - tree.y) <= 44))) {
      return warn(starStep ? "Posa l’estrella a la punta de l’arbre." : "Col·loca l’ornament sobre una branca.");
    }
    feedback.textContent = "";
    if (piece) Object.assign(piece, point);
    else {
      piece = { id, ...point };
      ornaments.push(piece);
    }
    if (phase === "guided" && ++progress === requests[request].total) {
      request++;
      progress = 0;
      selection();
      updateInstruction();
    } else if (phase === "guided") updateInstruction();
    else selection(null, piece);
    return true;
  }

  function coordinates(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * canvas.width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height };
  }

  function beginDrag(event, host, item) {
    if (drag) return;
    host.setPointerCapture(event.pointerId);
    cursor = null;
    drag = { ...item, pointer: event.pointerId, originX: event.clientX, originY: event.clientY,
      point: coordinates(event), moved: false };
  }

  canvas.addEventListener("pointerdown", event => {
    if (event.button !== 0 || (phase !== "guided" && phase !== "free")) return;
    const point = coordinates(event);
    const piece = phase === "free" && ornaments.findLast(item => Math.hypot(point.x - item.x, point.y - item.y) <= (item.id === "estrella" ? 43 : 32));
    if (piece) {
      selection(null, piece);
      beginDrag(event, canvas, { id: piece.id, piece });
      draw();
    } else if (selectedType || selectedPiece) {
      beginDrag(event, canvas, { id: selectedType || selectedPiece.id, piece: selectedPiece, tap: true });
    }
  }, { signal });

  stage.addEventListener("pointermove", event => {
    if (drag?.pointer !== event.pointerId) return;
    drag.point = coordinates(event);
    drag.moved ||= Math.hypot(event.clientX - drag.originX, event.clientY - drag.originY) > 5;
    if (drag.moved) draw();
  }, { signal });

  stage.addEventListener("pointerup", event => {
    if (drag?.pointer !== event.pointerId) return;
    const { id, piece, moved, tap } = drag;
    drag = null;
    if (moved || tap) place(id, coordinates(event), piece);
    draw();
  }, { signal });

  for (const name of ["pointercancel", "lostpointercapture"]) {
    stage.addEventListener(name, event => {
      if (drag?.pointer !== event.pointerId) return;
      drag = null;
      draw();
    }, { signal });
  }

  canvas.addEventListener("keydown", event => {
    if (!selectedType && !selectedPiece) return;
    const arrows = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] };
    const delta = arrows[event.key];
    if (delta) {
      event.preventDefault();
      cursor ??= { x: selectedPiece?.x ?? 600, y: selectedPiece?.y ?? (selectedType === "estrella" ? tree.y : 370) };
      cursor.x = Math.min(tree.x + tree.width, Math.max(tree.x, cursor.x + delta[0]));
      cursor.y = Math.min(tree.y + tree.height, Math.max(tree.y - 20, cursor.y + delta[1]));
      draw();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const id = selectedType || selectedPiece.id;
      const point = cursor || { x: 600, y: id === "estrella" ? tree.y : 370 };
      place(id, { ...point }, selectedPiece);
      draw();
    } else if (event.key === "Delete" && selectedPiece) remove.click();
  }, { signal });

  remove.onclick = () => {
    if (!selectedPiece) return;
    ornaments.splice(ornaments.indexOf(selectedPiece), 1);
    selection();
    draw();
  };
  find("[data-lights]").onclick = event => {
    lit = !lit;
    event.currentTarget.setAttribute("aria-pressed", lit);
    event.currentTarget.textContent = lit ? "Apaga els llums" : "Encén els llums";
    draw();
  };

  async function save() {
    const retry = find("[data-retry]");
    const replay = find("[data-replay]");
    retry.hidden = true;
    feedback.textContent = "Estem desant la recompensa…";
    try {
      await onComplete();
      if (signal.aborted) return;
      feedback.textContent = "🦁 Lleó Trencanous desbloquejat!";
      replay.disabled = false;
    } catch (error) {
      if (signal.aborted) return;
      console.error("Fàsia Advent", error);
      feedback.textContent = "Encara no hem pogut desar la recompensa.";
      retry.hidden = false;
    }
  }

  find("[data-finish]").onclick = () => {
    phase = "finished";
    lit = true;
    drag = cursor = null;
    selection();
    icon.hidden = count.hidden = true;
    instruction.textContent = celebration;
    find("[data-free]").hidden = true;
    find("[data-finished]").hidden = false;
    for (const button of palette) button.disabled = true;
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const startTime = performance.now();
    function celebrate(time) {
      draw(time - startTime);
      frame = requestAnimationFrame(celebrate);
    }
    draw();
    if (animate) frame = requestAnimationFrame(celebrate);
    find("[data-download]").focus({ preventScroll: true });
    save();
  };
  find("[data-download]").onclick = () => {
    draw(0, true);
    const link = document.createElement("a");
    link.download = "el-meu-arbre-fasia-advent.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };
  find("[data-retry]").onclick = save;
  find("[data-back]").onclick = onExit;
  find("[data-replay]").onclick = onReplay;
  find("h2").focus({ preventScroll: true });
  loadArt();
  return () => {
    controller.abort();
    cancelAnimationFrame(frame);
    stage.replaceChildren();
  };
}
