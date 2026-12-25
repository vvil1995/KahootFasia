import maps from "./geo/maps.js";
import { regions, stops, by, group } from "./missions.js";
import { cast, bags, vehicles } from "./characters.js";
import { load, state as s, pid, person, update, ranking } from "./progress.js";
import {
  shuffle,
  complete,
  unlocked,
  stars,
  accepts,
  stats,
} from "./engine.js";
import { bank, generate, choices, categories } from "./questions.js";
const $ = (q) => document.querySelector(q),
  main = $("main"),
  dialog = $("dialog");
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const img = (path, alt = "", cls = "") =>
  `<img class="${cls}" src="${path}" alt="${esc(alt)}">`;
const asset = (file, ...args) => img("assets/" + file + ".webp", ...args);
const photo = (t) =>
  img("geo/" + t.id + ".webp", "Fotografia del monument", "photo");
const flag = (t, label = "Bandera") =>
  img("geo/" + t.flag + ".svg", label, "flag");
const button = (title, act, cls = "", attrs = "") =>
  `<button class="${cls}" data-act="${act}" ${attrs}>${title}</button>`;
const talk = (who, text) =>
  `<aside>${asset("personatges/" + cast[who][0])}<div><b>${cast[who][1]}</b><br>${text}</div></aside>`;
const row = (content) => '<div class="row">' + content + "</div>";
const rating = (t) =>
  "★".repeat(s.best[t.id]?.stars || 0) +
  "☆".repeat(3 - (s.best[t.id]?.stars || 0));
const avatar = () => {
  const a = JSON.parse(sessionStorage.getItem("travelAvatar") || "null");
  return pid && a?.pid === pid && a.image
    ? img(esc(a.image), "Avatar", "avatar")
    : "";
};
let timer,
  trip,
  round,
  level = 0,
  timed = false,
  busy = false,
  filter = "",
  area = "all",
  mode = "practice";
const prefs = JSON.parse(localStorage.getItem("ft-options") || "{}");
function options() {
  document.body.classList.toggle(
    "still",
    prefs.reduce ?? matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  localStorage.setItem("ft-options", JSON.stringify(prefs));
}
options();
function popup(html) {
  dialog.innerHTML = html + button("Tanca", "close");
  dialog.showModal();
}
$("#options").onclick = () =>
  popup(
    "<h2>Preferències</h2>" +
      [
        ["reduce", "Redueix el moviment"],
        ["mute", "Silencia els sons"],
      ]
        .map(
          ([key, l]) =>
            `<label><input type="checkbox" data-option="${key}" ${(key === "reduce" ? document.body.classList.contains("still") : prefs.mute) ? "checked" : ""}>${l}</label>`,
        )
        .join("") +
      '<p><a href="geo/fonts.txt" target="_blank">Fonts i llicències</a> · <a href="geo/flags.txt" target="_blank">Banderes</a> · <a href="geo/maps.txt" target="_blank">Mapes</a></p>',
  );
let audio;
function beep() {
  if (prefs.mute || !window.AudioContext) return;
  audio ??= new AudioContext();
  const a = audio.createOscillator(),
    v = audio.createGain();
  a.frequency.value = 680;
  v.gain.value = 0.04;
  v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.14);
  a.connect(v).connect(audio.destination);
  a.start();
  a.stop(audio.currentTime + 0.15);
}
function screen(title, html, back = "world") {
  clearInterval(timer);
  clearTimeout(trip);
  main.innerHTML = title
    ? `<nav>${button("‹ Enrere", back)}${asset("interficie/logo", "Fàsia Travel", "logo")}${button("Passaport", "passport")}</nav><h1>${title}</h1>` +
      html
    : html;
  window.scrollTo(0, 0);
}
function cover() {
  screen(
    "",
    `<section class="cover">${asset("interficie/portada", "Fàsia Travel")}${button("JUGAR", "world", "gold")}<small>${pid ? "Hola, " + esc(person.display_name) : "Partida local · sense monedes"}</small></section>`,
  );
}
function map(
  key = "world",
  highlight = "",
  interactive = false,
  allowed = [],
  labels = false,
  extra = "",
) {
  const svg = Object.entries(maps[key])
    .sort(([a], [b]) => (a === highlight ? 1 : b === highlight ? -1 : 0))
    .map(([id, path]) => {
      const active = interactive && allowed.includes(id);
      return `<path d="${path}" class="${id === highlight ? "lit" : active ? "active" : ""}" ${active ? `data-act="loc:${id}" tabindex="0" role="button" aria-label="${by(id).name}"` : ""}/>`;
    })
    .join("");
  return `<svg class="map" viewBox="0 0 1000 560" aria-label="Mapa interactiu">${svg}${extra}</svg>`;
}
function world() {
  const markers = regions
    .map((r) => {
      const x = ((r.x + 180) * 1000) / 360,
        y = ((90 - r.y) * 560) / 180;
      const [dx, dy] = [
        [-59, -12],
        [4, 43],
        [34, -25],
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0],
        [0, -20],
      ][r.r];
      return `<g data-act="region:${r.r}" transform="translate(${x} ${y})"><line x2="${dx}" y2="${dy}" stroke="#003653" stroke-width="3"/><circle r="4" fill="#003653"/><circle cx="${dx}" cy="${dy}" stroke="#fff" stroke-width="3" r="25" fill="${unlocked(s, r.r) ? "#ffbb30" : "#b0c9d3"}"/><text x="${dx}" y="${dy + 8}">${r.r + 1}</text></g>`;
    })
    .join("");
  screen(
    "Atles de viatges",
    avatar() +
      talk(
        "hulk",
        s.visits.length
          ? "Aconsegueix 8 encerts de 10. Cada ruta superada et dona un bitllet."
          : "Benvingut a l’agència! Comença a Madrid. Obre la fitxa i prepara el teu primer viatge.",
      ) +
      `<div class="atlas"><section>${map("world", "", false, [], false, markers)}${row(button(asset("interficie/passaport") + "Passaport", "passport", "tool") + button(asset("maletes/" + s.bag) + "Maleta", "bag", "tool") + button("Altres reptes", "modes") + button("Rànquing", "rank"))}</section><section class="regions">${regions.map((r) => button(asset("guies/" + r.guide + "-" + r.id) + `<span>${r.r + 1}. ${r.name}<small>${!r.map ? "Pròximament " + r.intro : unlocked(s, r.r) ? group(r.r).filter((t) => s.best[t.id]?.stars).length + " / " + group(r.r).length : "Completa " + regions[r.r - 1].name}</small></span>`, "region:" + r.r, "dest", unlocked(s, r.r) ? "" : "disabled")).join("")}</section></div>`,
    "cover",
  );
}
function region(i) {
  const r = regions[i];
  if (!unlocked(s, i))
    return popup(
      r.map ? "Completa " + regions[i - 1].name : "Pròximament · " + r.name,
    );
  const list = group(i);
  const earned = list.filter((t) => s.best[t.id]?.stars).length;
  const greeting = complete(s, i)
    ? "Ja tens el segell! Torna a les parades per aconseguir les tres estrelles."
    : earned
      ? "Següent missió: " +
        list[earned].name +
        ". Explora la fitxa i troba el record."
      : r.intro;
  screen(
    r.name,
    `<aside>${asset("guies/" + r.guide + "-" + r.id)}<div>${greeting}</div></aside>` +
      talk(
        "pilot",
        "El primer bitllet de cada etapa és teu. Supera cada missió per obrir la següent ruta.",
      ) +
      '<div class="cards">' +
      list
        .map((t, j) =>
          button(
            photo(t) +
              `<b>${t.name}</b><small>${vehicles[transport(t)]} · ${rating(t)}</small>`,
            "trip:" + t.id,
            "card",
            j && !s.best[list[j - 1].id]?.stars ? "disabled" : "",
          ),
        )
        .join("") +
      "</div>",
  );
}
function transport(t) {
  const origin = by(s.history.at(-1)) || by("bcn");
  if (origin.id === "bal" || t.id === "bal")
    return ["tar", "bcn"].includes(origin.id) || ["tar", "bcn"].includes(t.id)
      ? "vaixell"
      : "avio";
  if (Math.abs(origin.x - t.x) > 15 || Math.abs(origin.y - t.y) > 11)
    return "avio";
  return t.vehicle;
}
function ticket(t) {
  const origin = by(s.history.at(-1)) || by("bcn");
  if (s.visits.includes(t.id)) return travel(t);
  const dx = t.x - origin.x,
    dy = t.y - origin.y;
  const direction =
    Math.abs(dx) * 0.72 > Math.abs(dy)
      ? dx > 0
        ? "est"
        : "oest"
      : dy > 0
        ? "nord"
        : "sud";
  const r = regions[t.r];
  screen(
    "Bitllet · " + t.name,
    talk(
      "pilot",
      "De " +
        origin.city +
        " a " +
        t.city +
        ". En quina direcció anem principalment?",
    ) +
      `<section class="panel">${asset("vehicles/" + transport(t), vehicles[transport(t)], "large")}<h2>${vehicles[transport(t)]} · ${t.city}</h2><p>El nord és a dalt. El punt blau és la sortida.</p>${map("route", "", false, [], false, [origin, t].map((v, i) => `<circle cx="${((v.x + 180) * 1000) / 360}" cy="${((90 - v.y) * 560) / 180}" r="2" fill="${i ? "#e65321" : "#003957"}"/>`).join("")).replace("0 0 1000 560", "464 103 115 73")}${row(
        shuffle(["nord", "sud", "est", "oest"])
          .map((v) =>
            button(
              v,
              v === direction ? "go:" + t.id : "direction:" + direction,
            ),
          )
          .join(""),
      )}<div id="direction"></div></section>`,
    "region:" + r.r,
  );
}
function travel(t) {
  const list = group(t.r),
    idx = list.indexOf(t);
  if (!unlocked(s, t.r) || (idx && !s.best[list[idx - 1].id]?.stars)) return;
  const origin = by(s.history.at(-1)) || by("bcn");
  const x = (v) => ((v.x + 180) * 1000) / 360,
    y = (v) => ((90 - v.y) * 560) / 180;
  const a = x(origin),
    b = y(origin),
    c = x(t),
    d = y(t),
    w = Math.max(40, Math.abs(a - c) + 32, Math.abs(b - d) * 2 + 36);
  const line = `M${a} ${b} Q${(a + c) / 2} ${Math.min(b, d) - w * 0.12} ${c} ${d}`;
  const route = map(
    "route",
    "",
    false,
    [],
    false,
    `<path class="route" d="${line}"/><circle cx="${c}" cy="${d}" r="1.5" fill="#fdaf12"/><image href="assets/vehicles/${transport(t)}.webp" width="12" height="9" x="-6" y="-5"><animateMotion dur="1.9s" fill="freeze" path="${line}"/></image>`,
  ).replace(
    "0 0 1000 560",
    [(a + c - w) / 2, (b + d - w * 0.56) / 2, w, w * 0.56].join(" "),
  );
  if (document.body.classList.contains("still") || t.id === origin.id)
    return arrive(t);
  screen(
    vehicles[transport(t)],
    talk("pilot", origin.name + " → " + t.name + " · Ruta orientativa") +
      '<div class="narrow">' +
      route +
      "</div>" +
      button("Salta el viatge", "arrive:" + t.id),
    "region:" + t.r,
  );
  trip = setTimeout(() => act("arrive", t.id), 2150);
}
async function arrive(t) {
  clearTimeout(trip);
  await update((p) => {
    if (!p.visits.includes(t.id)) p.visits.push(t.id);
    if (p.history.at(-1) !== t.id) p.history = [...p.history, t.id].slice(-30);
  });
  sheet(t);
}
const select = (id, items, val) =>
  `<select aria-label="${id}" id="${id}">${Object.entries(items)
    .map(
      ([key, l]) =>
        `<option value="${key}" ${key == val ? "selected" : ""}>${l}</option>`,
    )
    .join("")}</select>`;
const difficulty = () =>
  select("Dificultat", ["Fàcil", "Mitjana", "Difícil"], level) +
  `<label><input id="temps" type="checkbox" ${timed ? "checked" : ""}> Contrarellotge · 3 min</label>`;
function sheet(t, practice = false) {
  const r = regions[t.r];
  const destination =
    t.r === 2 ? t.name : t.r === 1 ? "Catalunya · Espanya" : "Espanya";
  screen(
    t.name,
    talk(
      "owl",
      "Busca el territori daurat. Pots tornar a llegir la fitxa abans de començar.",
    ) +
      `<article class="paper"><section>${flag(t)} ${destination}<h2>${t.capital} · Capital</h2>${map(r.map, t.id)}<p>${t.county ? "Comarca · " + t.county + "<br>" : ""}${t.fact}</p></section><section>${photo(t)}<h2>${t.monument} · ${t.city}</h2><p>${t.language} · ${t.food}</p><p>${t.type} · ${t.land} / Fauna · ${t.animal}</p>${t.story}</section></article>` +
      row(
        difficulty() +
          button(
            "Comença · 10 proves",
            (practice ? "free:" : "start:") + t.id,
            "gold",
          ),
      ),
    practice ? "modes" : "region:" + t.r,
  );
}
function passport() {
  let v = stats(s),
    total = Object.values(s.best).reduce((a, b) => a + b.stars, 0);
  screen(
    "Passaport de l’explorador",
    `<article class="paper"><section>${avatar()}<h2>${esc(person.display_name)}</h2><b>${Math.round((v.gifts / stops.length) * 100)}% · ${total} / 42 ★</b><p>${v.visits} visites diferents · ${v.master} dominis<br>${s.correct} encerts inicials de ${s.total} · ${s.rounds} reptes</p><p>★ 8 encerts · ★★ 9 encerts<br>★★★ 10 encerts sense pistes</p><div class="stamps">${regions.map((r) => asset("segells/" + r.id, r.name, complete(s, r.r) ? "" : "locked")).join("")}</div></section><section><h2>Quadern de ruta</h2>${stops.map((t) => `<div class="stamp ${s.best[t.id]?.stars ? "" : "pending"}">${flag(t)}${t.name} · ${!s.visits.includes(t.id) ? "Pendent" : rating(t) + " " + (s.best[t.id]?.score ?? 0) + "/10"}</div>`).join("")}</section></article><p>Últims viatges · ${s.history.map((id) => by(id).name).join(" → ") || "Cap encara"}</p>`,
  );
}
function bag(r = "all", preview = s.bag) {
  const gifts = stops.filter(
    (t) => (r === "all" || t.r == r) && s.best[t.id]?.stars,
  );
  screen(
    "La meva maleta",
    `<div class="paper"><section>${asset("maletes/" + preview, bags[preview], "large")}<h2>${bags[preview]}</h2>${preview === s.bag ? "Maleta equipada" : button("Tria aquesta maleta", "equip:" + preview, "gold")}</section><section class="bags">${Object.keys(
      bags,
    )
      .map((k) =>
        button(
          asset("maletes/" + k, bags[k]),
          "bag:" + k,
          k === preview ? "gold" : "",
        ),
      )
      .join(
        "",
      )}</section></div><h2>Records de viatge</h2>${select("Records", { all: "Totes les regions", 0: "Espanya", 1: "Catalunya", 2: "Europa" }, r)}<div class="cards">${gifts.map((t) => `<article class="card">${photo(t)}<h3>${t.gift} · ${t.name}</h3>${t.story}</article>`).join("") || "Supera missions per obtenir records."}</div>`,
  );
}
function modes() {
  const targets = stops.filter((t) => area === "all" || area === t.id);
  const cats = Object.fromEntries(
    targets.flatMap(bank).map((q) => [q.cat, categories[q.cat]]),
  );
  if (!cats[filter]) filter = "";
  screen(
    "Laboratori de viatges",
    talk(
      "cam",
      "Practica sense gastar bitllets. Els encerts de pràctica no donen monedes.",
    ) +
      `<section class="panel"><h2>Pràctica lliure</h2>${row(select("Territori", { all: "Tots els territoris", ...Object.fromEntries(stops.map((t) => [t.id, t.name])) }, area) + select("Disciplina", { "": "Totes les proves", ...cats }, filter))}${row(difficulty())}${row(button("Practica", "practice", "gold") + (area !== "all" ? button("Fitxa", "study:" + area) : ""))}</section>` +
      row(
        button("País misteriós", "daily") +
          button("On som?", "where") +
          button(
            "Repàs · " + s.mistakes.length,
            "review",
            "",
            s.mistakes.length ? "" : "disabled",
          ),
      ),
  );
}
function daily(guess) {
  const date = new Date().toISOString().slice(0, 10),
    pool = group(2);
  const t = pool[Math.floor(Date.parse(date) / 86400000) % pool.length];
  const today = s.day?.date === date ? s.day : { date, n: 1 };
  const clues = [t.animal, t.food, t.language, t.monument, t.capital];
  if (guess && today.score == null) {
    return update((p) => {
      if (p.day?.date === date && p.day.score != null) return;
      p.day = { date, n: today.n };
      if (guess === t.id) {
        p.solved++;
        p.day.score = 6 - today.n;
      } else if (today.n === 5) p.day.score = 0;
      else p.day.n++;
    }).then(() => daily());
  }
  screen(
    "País misteriós",
    talk("cam", "Una pista més per cada intent. Tens cinc intents avui.") +
      `<div class="panel">${clues
        .slice(0, today.n)
        .map(
          (v, i) =>
            "<p>" +
            ["Animal", "Cuina", "Idioma", "Monument", "Capital"][i] +
            " · " +
            v +
            "</p>",
        )
        .join(
          "",
        )}${today.score != null ? flag(t) + "<h2>" + t.name + " · " + today.score + " / 5 punts</h2>Torna demà!" : row(pool.map((v) => button(v.name, "guess:" + v.id)).join(""))}</div>`,
    "modes",
  );
}
function begin(deck, t = null, practice = false) {
  if (!deck.length) return modes();
  round = {
    deck,
    t,
    practice,
    index: 0,
    right: 0,
    hints: 0,
    wrong: [],
    reviewed: 0,
    results: {},
    deadline: timed ? Date.now() + 180000 : 0,
  };
  ask();
}
const locationButton = (q, a) =>
  button(
    q.mode === "flags"
      ? flag(
          stops.find((t) => t.name === a),
          "Bandera " + (round.opts.indexOf(a) + 1),
        )
      : a,
    "answer:" + round.opts.indexOf(a),
    "choice",
  );
function ask() {
  const r = round,
    q = r.deck[r.index],
    t = q.t;
  r.q = q;
  r.lock = false;
  r.help = false;
  r.opts = choices(q, level);
  const onMap = ["map", "drag"].includes(q.mode);
  const ids = group(t.r)
    .filter((v) => level === 2 || r.opts.includes(v.name))
    .map((v) => v.id);
  let visual = "";
  if (q.mode === "photo") visual = photo(t);
  if (q.mode === "flag") visual = flag(t);
  if (q.cat === "map")
    visual = map(regions[t.r].map, onMap ? "" : t.id, onMap, ids);
  const write = q.mode === "write" && level === 2;
  let controls = write
    ? '<form><input aria-label="Resposta" required autocomplete="off" placeholder="Escriu aquí"><button>Comprova</button></form>'
    : onMap
      ? (q.mode === "drag"
          ? '<button id="drag" draggable="true">' + t.name + "</button>"
          : "") +
        (level === 0 ? "<p>Zones verdes · " + r.opts.join(" o ") + "</p>" : "")
      : row(r.opts.map((a) => locationButton(q, a)).join(""));
  if (q.mode === "pair") {
    r.pairs = shuffle(r.opts).map((name) => stops.find((v) => v.name === name));
    controls =
      r.pairs
        .map((v, i) =>
          row(
            (q.cat === "flag" ? flag(v, "Bandera " + (i + 1)) : v.capital) +
              select("Parella" + i, { "-1": "Tria…", ...r.opts }, -1),
          ),
        )
        .join("") + button("Comprova", "pairs");
  }
  if (level === 0 && q.cat !== "map" && !visual)
    visual = map(regions[t.r].map, t.id);
  if (q.cat === "map" && level === 2 && onMap)
    visual = visual.replaceAll('class="active"', 'class="active mute"');
  const back = r.t && !r.practice ? "sheet:" + r.t.id : "modes";
  screen(
    (r.index >= 10 ? "Repàs" : "Prova " + (r.index + 1) + " / 10") +
      " · " +
      r.right +
      " encerts",
    `<section class="quiz"><b id="clock"></b>${talk(q.cat === "photo" ? "cam" : q.cat === "map" ? "owl" : "hulk", q.prompt)}<div id="visual">${visual}</div><div id="response">${controls}<p>${button("Pista · " + (2 - r.hints), "hint", "", r.hints >= 2 ? "disabled" : "")}</p><div id="hint"></div></div></section>`,
    back,
  );
  if (r.deadline && r.index < 10)
    timer = setInterval(() => {
      const left = Math.ceil((r.deadline - Date.now()) / 1000);
      $("#clock").textContent = left + " s";
      if (left <= 0) act("timeout");
    }, 300);
  const drag = $("#drag");
  if (drag) {
    drag.ondragstart = (e) => e.dataTransfer.setData("text/plain", t.name);
    drag.onpointerdown = (e) => {
      if (e.pointerType === "mouse") return;
      drag.setPointerCapture(e.pointerId);
    };
    drag.onpointermove = (e) => {
      if (drag.hasPointerCapture(e.pointerId)) {
        drag.style.translate = "none";
        const box = drag.getBoundingClientRect();
        drag.style.translate =
          e.clientX -
          box.x -
          box.width / 2 +
          "px " +
          (e.clientY - box.y - box.height / 2) +
          "px";
      }
    };
    drag.onpointerup = (e) => {
      drag.style.translate = "none";
      const a = document.elementFromPoint(e.clientX, e.clientY)?.dataset.act;
      if (a?.startsWith("loc:")) act(...a.split(":"));
    };
  }
}
function hint() {
  const r = round,
    q = r.q;
  if (r.lock || r.help || r.hints >= 2) return;
  r.help = true;
  r.hints++;
  const text =
    q.cat === "map"
      ? "Mira la zona daurada."
      : q.mode === "flags"
        ? "Compara la forma i els colors."
        : "Comença per «" + q.answer.slice(0, 2) + "…»";
  $("#hint").innerHTML =
    text +
    (q.cat === "map"
      ? map(regions[q.t.r].map, q.t.id)
      : q.mode === "flags"
        ? flag(q.t)
        : "");
  $("#response p button").disabled = true;
}
async function answer(value) {
  const r = round;
  if (!r || r.lock) return;
  clearInterval(timer);
  r.lock = true;
  $("#response").inert = true;
  const q = r.q,
    ok = accepts(value, q.answer),
    first = r.index < 10;
  if (ok) {
    beep();
    if (first) r.right++;
    else r.reviewed++;
  } else if (first) r.wrong.push(q);
  r.results[q.key] = (r.results[q.key] ?? true) && ok;
  if (
    !ok ||
    (q.cat === "flag" && !s.flags.includes(q.t.id)) ||
    (q.cat === "capital" && !s.capitals.includes(q.t.id)) ||
    s.mistakes.includes(q.key)
  ) {
    await update((p) => {
      if (!ok && !p.mistakes.includes(q.key)) p.mistakes.push(q.key);
      if (ok && first && r.results[q.key]) {
        p.mistakes = p.mistakes.filter((k) => k !== q.key);
        const list =
          q.cat === "flag" ? p.flags : q.cat === "capital" ? p.capitals : null;
        if (list && !list.includes(q.t.id)) list.push(q.t.id);
      }
    });
  }
  if (r.index === 9) r.deck.push(...shuffle(r.wrong));
  $("#response").inert = false;
  $("#response").innerHTML =
    `<article class="feedback"><h2>${ok ? "Molt bé!" : "Ho repassarem"}</h2><b>${q.answer}</b><p>${q.why}</p>${q.mode === "pair" ? r.pairs.map((v) => row((q.cat === "flag" ? flag(v) : v.capital) + " · " + v.name)).join("") : ""}${q.cat === "map" ? map(regions[q.t.r].map, q.t.id) : q.cat === "flag" ? flag(q.t) : ""}${button("Torna a llegir", "repeat")}${button(r.index + 1 === r.deck.length ? "Resultat" : "Continua", "next", "gold")}</article>`;
  $("#response").scrollIntoView({ block: "nearest" });
}
async function finish() {
  const r = round,
    t = r.t,
    n = r.right,
    k = stars(n, r.hints),
    campaign = t && !r.practice;
  const coins = await update((p) => {
    p.rounds++;
    p.correct += n;
    p.total += 10;
    if (campaign) {
      const old = p.best[t.id] || { score: 0, stars: 0 };
      p.best[t.id] = {
        score: Math.max(n, old.score),
        stars: Math.max(k, old.stars),
      };
    }
  });
  const success = campaign && k;
  const next = success && stops[stops.indexOf(t) + 1];
  screen(
    n + " / 10 encerts inicials",
    `<section class="panel"><h2>${"★".repeat(k) + "☆".repeat(3 - k)}</h2><p>Repàs · ${r.reviewed} / ${r.wrong.length} · Pistes · ${r.hints}</p>${success ? asset("maletes/" + s.bag, "", "mini") + "<h2>" + t.gift + "</h2>" + t.story + "<p>Bitllet de ruta disponible" + (coins ? " · +1 moneda" : "") + "</p>" + (complete(s, t.r) ? asset("segells/" + regions[t.r].id, "Segell regional", "large") : "") : campaign ? "Calen 8 encerts inicials. Torna a mirar la fitxa." : "Pràctica completada."}</section>` +
      row(
        button("Torna-hi", "retry") +
          (next
            ? button("Bitllet · " + next.name, "trip:" + next.id, "gold")
            : "") +
          button(
            campaign ? "Rutes" : "Altres reptes",
            campaign ? "region:" + t.r : "modes",
            "gold",
          ),
      ),
  );
}
async function rank() {
  const rows = await ranking();
  screen(
    "Territoris dominats",
    '<section class="panel">Tres estrelles per territori. Mateixa puntuació, mateixa posició.' +
      rows
        .map(
          (v) =>
            "<p>" +
            (1 + rows.filter((x) => +x.master > +v.master).length) +
            ". " +
            esc(v.display_name) +
            " · " +
            Number(v.master) +
            "</p>",
        )
        .join("") +
      (rows.length ? "" : "Encara no hi ha dominis.") +
      "</section>",
  );
}
function launch(action, id) {
  mode = action;
  const t = by(id);
  if (action === "review") {
    const concepts = shuffle(
      shuffle(s.mistakes)
        .flatMap((k) => {
          const [key, cat] = k.split(".");
          return by(key)
            ? shuffle(bank(by(key)).filter((q) => q.cat === cat))
            : [];
        })
        .filter(Boolean),
    );
    if (!concepts.length) return modes();
    return begin(
      Array.from({ length: 10 }, (_, i) => concepts[i % concepts.length]),
      null,
      true,
    );
  }
  if (action === "where")
    return begin(
      shuffle(stops)
        .slice(0, 10)
        .map((t) =>
          bank(t).find((q) => q.mode === "photo" && q.answer === t.name),
        ),
      null,
      true,
    );
  if (t) {
    const prior = group(t.r).filter(
      (v) => v.id !== t.id && s.best[v.id]?.stars,
    );
    const deck = generate([t], action === "free" ? filter : "");
    if (prior.length && action === "start")
      deck.splice(7, 3, ...generate(prior, "", 3));
    return begin(deck, t, action === "free");
  }
  begin(generate(area === "all" ? stops : [by(area)], filter), null, true);
}
async function act(a, id) {
  if (busy) return;
  busy = true;
  try {
    const t = by(id);
    switch (a) {
      case "close":
        return dialog.close();
      case "cover":
        return cover();
      case "world":
        return world();
      case "region":
        return region(+id);
      case "trip":
        return await ticket(t);
      case "direction":
        $("#direction").textContent =
          "Mira el punt taronja. La direcció és " + id + ".";
        return;
      case "go":
        return await travel(t);
      case "arrive":
        return await arrive(t);
      case "sheet":
      case "study":
        return sheet(t, a === "study");
      case "passport":
        return passport();
      case "bag":
        return bag("all", id);
      case "equip":
        await update((p) => (p.bag = id));
        return bag();
      case "modes":
        return modes();
      case "daily":
        return await daily();
      case "guess":
        return await daily(id);
      case "rank":
        return await rank();
      case "start":
      case "free":
      case "practice":
      case "where":
      case "review":
        return launch(a, id);
      case "retry":
        return launch(mode, round.t?.id);
      case "hint":
        return hint();
      case "repeat":
        return popup(talk("owl", round.q.why));
      case "pairs": {
        const values = round.pairs.map((v, i) => $("#Parella" + i).value);
        if (values.includes("-1"))
          return popup("Tria una resposta per a cada parella.");
        return await answer(
          round.pairs.every((v, i) => round.opts[values[i]] === v.name)
            ? round.q.answer
            : "",
        );
      }
      case "loc":
        return await answer(t.name);
      case "answer":
        return await answer(round.opts[id]);
      case "typed":
        return await answer(id);
      case "timeout":
        clearInterval(timer);
        round.deadline = 0;
        round.deck.splice(round.index);
        return await finish();
      case "next":
        if (++round.index < round.deck.length) return ask();
        return await finish();
    }
  } catch (e) {
    console.warn(e);
    popup(
      a === "rank"
        ? "No es pot consultar el rànquing ara."
        : "No hem pogut desar els canvis. Comprova la connexió i torna a obrir el repte.",
    );
    world();
  } finally {
    busy = false;
  }
}
document.onclick = (e) => {
  const a = e.target.closest("[data-act]")?.dataset.act;
  if (a) act(...a.split(":"));
};
document.onkeydown = (e) => {
  if (e.target.matches("path[data-act]") && ["Enter", " "].includes(e.key)) {
    e.preventDefault();
    act(...e.target.dataset.act.split(":"));
  }
};
document.onsubmit = (e) => {
  e.preventDefault();
  act("typed", e.target.querySelector("input").value);
};
document.ondragover = (e) => e.preventDefault();
document.ondrop = (e) => {
  e.preventDefault();
  if ($("#drag") && e.target.dataset.act?.startsWith("loc:"))
    act(...e.target.dataset.act.split(":"));
};
document.onchange = (e) => {
  const x = e.target;
  if (x.dataset.option) {
    prefs[x.dataset.option] = x.checked;
    options();
  }
  if (x.id === "Dificultat") level = +x.value;
  if (x.id === "temps") timed = x.checked;
  if (x.id === "Territori") {
    area = x.value;
    modes();
  }
  if (x.id === "Disciplina") filter = x.value;
  if (x.id === "Records") bag(x.value);
};
$("#home").onclick = (e) => {
  if (busy) e.preventDefault();
};
if (pid)
  $("#home").href += "?return=profile&profile=" + encodeURIComponent(pid);
try {
  await load();
  cover();
} catch {
  main.innerHTML =
    '<h1>No hem pogut obrir el passaport.</h1><a href="">Torna-ho a provar</a>';
}
