import { regions, stops } from "./missions.js";
import { cast, bags, vehicles } from "./characters.js";
import { load, state as s, pid, person, update, ranking } from "./progress.js";
import { shuffle } from "./engine.js";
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
const asset = (file, ...args) => img("assets/" + file + ".webp" + (file === "segells/espanya" ? "?v=e6b72fe7" : ""), ...args);
const photo = (t) =>
  img("geo/" + t.id + ".webp", "Fotografia del monument", "photo");
const flag = (t, label = "Bandera") =>
  img("geo/" + t.flag + ".svg", label, "flag");
const button = (title, act, cls = "", attrs = "") =>
  `<button class="${cls}" data-act="${act}" ${attrs}>${title}</button>`;
const talk = (who, text) =>
  `<aside>${asset("personatges/" + cast[who][0])}<div><b>${cast[who][1]}</b><br>${text}</div></aside>`;
const row = (content) => '<div class="row">' + content + "</div>";
const avatar = () => {
  const a = JSON.parse(sessionStorage.getItem("travelAvatar") || "null");
  return pid && a?.pid === pid && a.image
    ? img(esc(a.image), "Avatar", "avatar")
    : "";
};
let round,
  level = 0,
  busy = false;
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
const select = (id, items, val) =>
  `<select aria-label="${id}" id="${id}">${Object.entries(items)
    .map(
      ([key, l]) =>
        `<option value="${key}" ${key == val ? "selected" : ""}>${l}</option>`,
    )
    .join("")}</select>`;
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
import {
  games,
  sections,
  plans,
  passed,
  openLevel,
  earned,
  score,
  record,
  items,
  answers,
  makeQuestion,
  correct,
  regions2,
} from "./academy.js";
import { board, mount, location } from "./puzzle.js";
const labels = ["Fàcil", "Mitjana", "Difícil"];
const stamp = (key) =>
  key === "world" ? asset("interficie/logo") : asset("segells/" + key);
let game,
  section,
  plan,
  practice = false,
  tab = "flags";
function world() {
  const art = [
    flag({ flag: "fr" }) + flag({ flag: "es" }) + flag({ flag: "it" }),
    photo({ id: "fr" }),
    asset("vehicles/avio"),
    asset("guies/linx-espanya"),
    asset("guies/ruc-catalunya"),
    photo({ id: "it" }),
    asset("guies/pingui-antartida"),
    asset("personatges/camaleo-fotograf"),
  ];
  screen(
    "Acadèmia geogràfica",
    talk("hulk", "Tria un joc. Pots començar per on vulguis!") +
      '<section class="academy">' +
      Object.entries(games)
        .map(([id, title], i) =>
          button("<span>" + art[i] + "</span>" + title, "game:" + id),
        )
        .join("") +
      "</section>" +
      row(
        button(
          asset("interficie/passaport") + "Passaport",
          "passport",
          "tool",
        ) + button(asset("maletes/" + s.bag) + "Maleta", "bag", "tool"),
      ),
    "cover",
  );
}
function hub() {
  screen(
    games[game],
    talk(
      game === "mystery" || game === "photos" ? "cam" : "pilot",
      game === "mystery"
        ? "Descobreix el país amb cinc pistes o menys."
        : "Tria una destinació o una activitat.",
    ) +
      '<section class="cards">' +
      sections(game)
        .map((x) =>
          button(
            stamp(x.region) +
              "<b>" +
              x.name +
              "</b><small>" +
              x.levels.filter((l) => passed(s, l)).length +
              " / " +
              x.levels.length +
              "</small>",
            "section:" + x.id,
            "card",
          ),
        )
        .join("") +
      "</section>",
  );
}
function guide(key) {
  const r = regions.find((x) => x.id === key);
  return r
    ? asset("guies/" + r.guide + "-" + key)
    : asset("personatges/colom-pilot");
}
function levels() {
  const list = section.levels;
  screen(
    section.name,
    "<aside>" +
      guide(section.region) +
      "<div>Tria la dificultat. Practicar no canvia els segells.</div></aside>" +
      row(
        select("Dificultat", labels, level) +
          (section.type === "mystery"
            ? ""
            : button(
                practice ? "Pràctica lliure ✓" : "Pràctica lliure",
                "toggle",
                practice ? "gold" : "",
              )),
      ) +
      '<section class="cards">' +
      list
        .map((l) => {
          const saved = s.academy?.runs?.[l.id + "." + level];
          const best = s.academy?.best[l.id]?.[level],
            ok = practice || openLevel(s, l);
          return button(
            (section.type === "mystery"
              ? "Practica"
              : section.type === "daily"
                ? "Avui"
                : l.name) +
              "<small>" +
              (game === "mystery" ? "1 país" : l.ids.length + " activitats") +
              "</small><strong>" +
              ("★".repeat(best?.[1] || 0) || "☆☆☆") +
              "</strong><small>" +
              (!ok
                ? "Bloquejat"
                : saved && !practice
                  ? "Continua · " + saved.index + " / " + l.ids.length
                  : best
                    ? "Millor marca · " +
                      best[0] +
                      "%" +
                      (best[2] != null ? " · " + best[2] + " punts" : "")
                    : passed(s, l)
                      ? "Superat"
                      : "Comença") +
              "</small>",
            "start:" + l.id,
            "card",
            ok ? "" : "disabled",
          );
        })
        .join("") +
      "</section>" +
      row(
        button(
          "Repassa els errors",
          "review",
          "",
          list.some((l) => s.academy?.errors[l.id]?.length) ? "" : "disabled",
        ),
      ),
    "hub",
  );
}
function passport() {
  const list = sections(tab).filter((x) => x.type !== "mystery");
  const all = list.flatMap((x) => x.levels);
  const n = all.filter((l) => passed(s, l)).length;
  screen(
    "Passaport · " + esc(person.display_name),
    avatar() +
      row(
        Object.entries(games)
          .map(([id, title]) =>
            button(title, "tab:" + id, tab === id ? "gold" : ""),
          )
          .join(""),
      ) +
      "<p>" +
      n +
      " / " +
      all.length +
      " grups · " +
      Math.round((100 * n) / all.length) +
      "% · " +
      all.reduce((a, l) => a + earned(s, l), 0) +
      ' ★</p><div class="cards">' +
      list
        .map((x) => {
          const done = passed(s, x.levels.at(-1));
          return (
            '<article class="card"><div class="' +
            (done ? "" : "locked") +
            '">' +
            stamp(x.region) +
            "</div><b>" +
            games[tab] +
            " · " +
            x.name +
            "</b><p>" +
            (done ? "Segell aconseguit" : "Segell bloquejat") +
            "</p>" +
            x.levels
              .map((l) => {
                const best = s.academy?.best[l.id] || {};
                const d = labels.filter((_, i) => best[i]?.[1]).at(-1);
                return (
                  "<small>" +
                  l.name +
                  " · " +
                  (d || "Pendent") +
                  " · " +
                  earned(s, l) +
                  " ★ · " +
                  (s.academy?.attempts[l.id] || 0) +
                  " intents</small>"
                );
              })
              .join("") +
            "</article>"
          );
        })
        .join("") +
      "</div><details><summary>Viatges anteriors</summary>" +
      stops.map((t) => t.name + " " + rating(t)).join(" · ") +
      "</details>",
  );
}
function start(l, review = false) {
  if (!review && !practice && !openLevel(s, l)) return;
  plan = l;
  const type = section.type,
    daily = type === "daily",
    mystery = daily || type === "mystery";
  const day = new Date().toISOString().slice(0, 10);
  const key = l.id + "." + level + (daily ? day : "");
  const free = review || practice || type === "mystery";
  if (daily && !free && s.academy?.day === day)
    return popup("Avui ja has jugat. Torna demà o practica lliurement.");
  let ids = review
    ? [...s.academy.errors[l.id]]
    : mystery
      ? [
          daily
            ? l.ids[Math.floor(Date.parse(day) / 86400000) % l.ids.length]
            : shuffle(l.ids)[0],
        ]
      : l.ids;
  if (section.type === "build" && section.region === "world")
    ids = [...ids].sort((a, b) => items[a].r.localeCompare(items[b].r));
  const saved = !free && s.academy?.runs?.[key];
  round = {
    ids,
    key,
    review,
    free,
    mystery,
    day,
    index: 0,
    right: 0,
    hints: 0,
    wrong: [],
    clue: 0,
    ...saved,
  };
  ask();
}
function checkpoint(p, finish = false) {
  const a = (p.academy ??= { best: {}, errors: {}, paid: [], attempts: {} });
  a.runs ??= {};
  if (finish) delete a.runs[round.key];
  else {
    const { index, right, hints, wrong, clue, miss } = round;
    a.runs[round.key] = { index, right, hints, wrong: [...wrong], clue, miss };
  }
}
function ask() {
  const r = round,
    t = items[r.ids[r.index]];
  r.t = t;
  r.lock = false;
  const q = (r.q = makeQuestion(plan, t, level, r.index));
  const build = q.mode === "build",
    loc = q.mode === "locate";
  let visual = "",
    prompt = q.prompt;
  if (build || q.mode === "identify")
    visual = board(t, {
      active: r.ids,
      done: r.ids.slice(0, r.index),
      d: level,
      highlight: !build,
      build,
    });
  if (build)
    prompt =
      level === 2
        ? "Arrossega la peça al mapa."
        : "Arrossega la peça · " + t.name;
  if (q.mode === "chooseFlag") visual = "<h2>" + t.name + "</h2>";
  if (q.mode === "flags" || (q.mode === "capital" && t.flag)) visual = flag(t);
  if (q.mode === "capital" && !t.flag) visual = board(t, { highlight: true });
  if (t.file) visual = photo({ id: t.file });
  if (loc || q.mode === "land") visual += location(t, !loc);
  if (r.mystery) {
    prompt = "Quin país és? · " + (5 - r.clue) + " punts";
    const clues = [
      regions2[t.r],
      '<div class="partial">' + flag(t) + "</div>",
      board(t, { highlight: true }),
      answers(t)[0],
      flag(t),
    ];
    visual = clues.slice(0, r.clue + 1).join(" ");
  }
  const mapControls = row(
    button("−", "noop", "", 'id="minus" aria-label="Allunya"') +
      button("+", "noop", "", 'id="plus" aria-label="Apropa"') +
      (build && level === 0
        ? button("Centra", "noop", "", 'id="focusPiece"')
        : ""),
  );
  if (build || loc || q.mode === "identify") {
    const i = visual.indexOf("<svg");
    visual =
      visual.slice(0, i) +
      '<div class="viewport">' +
      visual.slice(i) +
      "</div>" +
      mapControls;
  }
  let controls =
    level === 2
      ? '<form><input required aria-label="Resposta" autocomplete="off" placeholder="Escriu aquí"><button>Comprova</button></form>'
      : row(
          q.options
            .map((a, i) =>
              button(
                q.mode === "chooseFlag"
                  ? flag(
                      Object.values(items).find((v) => v.flag && v.name === a),
                      "Bandera " + (i + 1),
                    )
                  : a,
                "answer:" + i,
                "choice",
              ),
            )
            .join(""),
        );
  if (q.mode === "photoMatch" || q.mode === "match") {
    if (q.mode === "photoMatch") {
      r.pairs = shuffle(q.options);
      controls =
        r.pairs
          .map((a, i) =>
            row(
              items[
                Object.keys(items).find(
                  (k) => items[k].country && items[items[k].country].name === a,
                )
              ].name + select("pair" + i, { "-1": "Tria…", ...q.options }, -1),
            ),
          )
          .join("") + button("Comprova", "pairs");
    } else {
      r.pairs = shuffle(q.options);
      controls =
        r.pairs
          .map((a, i) =>
            row(
              Object.values(items).find(
                (v) => v.r === t.r && answers(v)[0] === a,
              ).name + select("pair" + i, { "-1": "Tria…", ...q.options }, -1),
            ),
          )
          .join("") + button("Comprova", "pairs");
    }
  }
  if (build)
    controls =
      '<div class="tray"><div id="detail"></div><div id="piece"></div></div><p id="status">' +
      (r.miss ? "Torna-ho a provar." : "") +
      "</p>";
  if (loc) controls = "";
  if (r.mystery && r.clue < 4) controls += button("Una altra pista", "clue");
  screen(
    section.name + " · " + (r.index + 1) + " / " + r.ids.length,
    '<section class="quiz">' +
      talk(t.file || r.mystery ? "cam" : "owl", prompt) +
      '<div id="visual">' +
      visual +
      '</div><div id="response">' +
      controls +
      "</div></section>",
    "levels",
  );
  if (build || loc || q.mode === "identify")
    mount(
      t,
      build,
      level,
      (ok) => act("result", ok),
      () => {
        $("#status").textContent = "Gairebé! Torna a arrossegar la peça.";
        if (!r.miss) {
          r.miss = true;
          if (!r.free)
            update((p) => checkpoint(p)).catch(() =>
              popup("No s’ha pogut desar."),
            );
        }
      },
    );
}
async function result(ok) {
  const r = round,
    t = r.t,
    q = r.q;
  if (r.lock) return;
  if (!ok && r.mystery && r.clue < 4) {
    r.miss = true;
    return clue();
  }
  r.lock = true;
  const first = ok && !r.miss;
  if (first) r.right++;
  else r.wrong.push(t.id);
  if (ok) beep();
  r.index++;
  r.miss = false;
  const last = r.index === r.ids.length;
  const mark = score(r.right, r.ids.length, r.hints);
  if (r.mystery) mark.push(ok ? 5 - r.clue : 0);
  let coins = 0;
  if (!r.free || (r.review && last))
    coins = await update((p) => {
      if (!r.free) checkpoint(p, last);
      if (last) {
        record(p, plan, level, mark, r.wrong, r.review);
        if (section.type === "daily" && !r.review) p.academy.day = r.day;
      }
    });
  r.mark = mark;
  r.coins = coins;
  if (q.mode !== "build")
    $("#visual").innerHTML =
      q.mode === "locate" || q.mode === "land"
        ? location(t, true)
        : section.type === "flags"
          ? flag(t)
          : t.file
            ? photo({ id: t.file })
            : t.path
              ? board(t, { highlight: true })
              : "";
  let explanation =
    section.type === "caps"
      ? t.name + " · " + answers(t).join(" / ")
      : t.file
        ? t.name + " · " + t.city + " · " + items[t.country].name
        : t.name;
  if (q.mode === "photoMatch" || q.mode === "match") {
    explanation = r.pairs
      .map((a) => {
        const v = Object.values(items).find((v) =>
          q.mode === "photoMatch"
            ? v.country && items[v.country].name === a
            : v.r === t.r && answers(v)[0] === a,
        );
        return v.name + " · " + a;
      })
      .join("<br>");
  }
  $("#response").innerHTML =
    '<div class="feedback"><b>' +
    (ok ? "Molt bé!" : "Ho repassarem.") +
    "</b><h2>" +
    explanation +
    "</h2>" +
    button(last ? "Resultat" : "Continua", "next", "gold") +
    "</div>";
  $("#response").scrollIntoView({ block: "nearest" });
}
async function clue() {
  round.clue++;
  round.hints++;
  if (!round.free) await update((p) => checkpoint(p));
  ask();
}
function finish() {
  const r = round,
    [pct, n, points] = r.mark;
  const seal = !r.free && plan.final && n;
  screen(
    "Resultat",
    (!r.free && n && !document.body.classList.contains("still")
      ? asset("vehicles/" + Object.keys(vehicles)[plan.i % 4], "", "flight")
      : "") +
      '<section class="panel"><h2>' +
      r.right +
      " / " +
      r.ids.length +
      " encerts inicials · " +
      pct +
      "%</h2><h2>" +
      "★".repeat(n) +
      "☆".repeat(3 - n) +
      "</h2>" +
      (r.mystery ? points + " punts · " : "") +
      (r.free
        ? "Entrenament"
        : n
          ? "Repte superat!"
          : "Pots tornar-ho a provar.") +
      (r.coins ? " · +1 moneda" : "") +
      (seal
        ? '<div class="award">' +
          stamp(section.region) +
          "</div>" +
          games[game] +
          " · " +
          section.name
        : "") +
      "</section>" +
      row(
        button("Nivells", "levels") +
          button("Passaport", "tab:" + game, "gold"),
      ),
    "levels",
  );
}
async function act(a, id) {
  if (busy) return;
  busy = true;
  try {
    switch (a) {
      case "close":
        return dialog.close();
      case "cover":
        return cover();
      case "world":
        return world();
      case "game":
        game = id;
        practice = false;
        return hub();
      case "hub":
        return hub();
      case "section":
        section = sections(game).find((x) => x.id === id);
        return levels();
      case "levels":
        return levels();
      case "toggle":
        practice = !practice;
        return levels();
      case "start":
        return start(plans[id]);
      case "review":
        return start(
          section.levels.find((l) => s.academy.errors[l.id]?.length),
          true,
        );
      case "bag":
        return bag("all", id);
      case "equip":
        await update((p) => (p.bag = id));
        return bag();
      case "tab":
        tab = id;
        return passport();
      case "passport":
        return passport();
      case "answer":
        return await result(round.q.options[id] === round.q.answer);
      case "typed":
        return await result(correct(round.t, round.q, id));
      case "result":
        return await result(id);
      case "pairs": {
        const values = round.pairs.map((_, i) => $("#pair" + i).value);
        if (values.includes("-1")) return popup("Completa les parelles.");
        return await result(
          values.every((v, i) => round.q.options[v] === round.pairs[i]),
        );
      }
      case "clue":
        return await clue();
      case "next":
        return round.index === round.ids.length ? finish() : ask();
    }
  } catch (e) {
    console.error(e);
    world();
    popup("Comprova la connexió. Torna a obrir el nivell.");
  } finally {
    busy = false;
  }
}
document.onclick = (e) => {
  const a = e.target.closest("[data-act]")?.dataset.act;
  if (a) act(...a.split(":"));
};
document.onsubmit = (e) => {
  e.preventDefault();
  act("typed", e.target.querySelector("input").value);
};
document.onchange = (e) => {
  const x = e.target;
  if (x.dataset.option) {
    prefs[x.dataset.option] = x.checked;
    options();
  }
  if (x.id === "Dificultat") {
    level = +x.value;
    levels();
  }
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
