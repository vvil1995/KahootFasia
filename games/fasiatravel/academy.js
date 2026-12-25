import geo from "./geo/catalog.js";
import { photos, physical } from "./content.js";
import { shuffle, accepts } from "./engine.js";
export const games = {
  flags: "Banderes del món",
  caps: "Capitals del món",
  build: "Construeix el món",
  es: "Comunitats i províncies",
  cat: "Descobreix Catalunya",
  photos: "Monuments del món",
  nature: "Geografia física",
  mystery: "País misteriós",
};
export const regions2 = {
  europa: "Europa",
  africa: "Àfrica",
  asia: "Àsia",
  "america-nord": "Amèrica del Nord, Central i Carib",
  "america-sud": "Amèrica del Sud",
  oceania: "Oceania",
  world: "Món",
};
export const items = { ...geo },
  plans = {},
  catalog = [];
const ids = (r) => Object.keys(geo).filter((k) => geo[k].r === r);
export const countries = Object.keys(regions2).flatMap(ids);
const chunks = (arr, n) =>
  Array.from({ length: n }, (_, i) =>
    arr.slice(
      Math.floor((arr.length * i) / n),
      Math.floor((arr.length * (i + 1)) / n),
    ),
  );
export const sections = (g) => catalog.filter((x) => x.game === g);
function add(game, key, name, region, type, list, n = 1) {
  const id = game + "-" + key,
    section = { game, id, name, region, type, levels: [] };
  catalog.push(section);
  const sets = n === 1 ? [list] : [...chunks(list, n), list];
  section.levels = sets.map((ids, i) => {
    const final = i === sets.length - 1;
    const l = {
      id: id + "-" + (final ? "all" : i),
      name: final
        ? "Repte final · " + name
        : name + " " + ["I", "II", "III", "IV", "V", "VI"][i],
      ids,
      section,
      final,
      i,
    };
    plans[l.id] = l;
    return l;
  });
}
const globalOrder = Array.from({ length: 54 }, (_, i) =>
  Object.keys(regions2).map((r) => ids(r)[i]),
)
  .flat()
  .filter(Boolean);
for (const game of ["flags", "caps", "build"])
  Object.entries(regions2).forEach(([r, name], i) =>
    add(
      game,
      r,
      name,
      r,
      game,
      r === "world" ? globalOrder : ids(r),
      [3, 4, 4, 3, 2, 2, 3][i],
    ),
  );
for (const [r, label, n] of [
  ["cc", "Comunitats i ciutats autònomes", 3],
  ["sp", "Províncies", 5],
]) {
  const list = ids(r).filter((id) => r !== "sp" || +id.slice(2) <= 50);
  for (const [type, title] of [
    ["identify", label],
    ["caps", r === "cc" ? "Capitals autonòmiques" : "Capitals de província"],
    ["build", "Construeix · " + label],
  ])
    add("es", r + type, title, "espanya", type, list, n);
}
const counties = ids("co").sort((a, b) => geo[a].x - geo[b].x);
add("cat", "prov", "Províncies", "catalunya", "identify", ids("cat"));
for (const [type, title] of [
  ["identify", "Comarques i Aran"],
  ["caps", "Capitals de comarca"],
  ["build", "Construeix Catalunya"],
])
  add("cat", type, title, "catalunya", type, counties, 5);
const monuments = photos.split("\n").map((line) => {
  const [file, name, city, country] = line.split("|"),
    id = "pic" + file;
  items[id] = { id, file, name, city, country, r: geo[country].r };
  return id;
});
add(
  "cat",
  "photo",
  "Llocs emblemàtics",
  "catalunya",
  "photo",
  monuments.filter((k) => items[k].country === "ES"),
);
for (const r of Object.keys(regions2).slice(0, 6)) {
  const list = monuments.filter((k) => items[k].r === r);
  add("photos", r, regions2[r], r, "photo", list, list.length >= 4 ? 2 : 1);
}
Object.entries(physical).forEach(([name, data], i) => {
  const list = data.split(";").map((line, j) => {
    const [title, x, y] = line.split(","),
      id = "land" + i + "_" + j;
    items[id] = { id, name: title, x: +x, y: +y, r: i === 7 ? "cat" : "world" };
    return id;
  });
  add(
    i === 7 ? "cat" : "nature",
    "land" + i,
    name,
    i === 6 ? "antartida" : i === 7 ? "catalunya" : "world",
    "land",
    list,
    2,
  );
});
add("mystery", "daily", "Repte diari", "world", "daily", countries);
add("mystery", "free", "Pràctica lliure", "world", "mystery", countries);
export const earned = (s, l) =>
  Math.max(0, ...Object.values(s.academy?.best[l.id] || {}).map((v) => v[1]));
export const passed = (s, l) => earned(s, l) > 0;
export function openLevel(s, l) {
  const sec = l.section;
  if (
    sec.region === "world" &&
    ["flags", "caps", "build"].includes(sec.game) &&
    !sections(sec.game)
      .slice(0, 6)
      .every((x) => passed(s, x.levels.at(-1)))
  )
    return false;
  return sec.levels.slice(0, l.i).every((v) => passed(s, v));
}
export function score(right, total, hints) {
  const pct = Math.floor((100 * right) / total);
  return [pct, pct === 100 && !hints ? 3 : pct >= 90 ? 2 : pct >= 80 ? 1 : 0];
}
export function record(s, l, d, result, errors, review = false) {
  const a = (s.academy ??= { best: {}, errors: {}, paid: [], attempts: {} });
  const id = l.id;
  a.errors[id] = [...new Set(errors)];
  if (review) return;
  const best = (a.best[id] ??= {});
  a.attempts[id] = (a.attempts[id] || 0) + 1;
  if (
    !best[d] ||
    result[0] > best[d][0] ||
    result[1] > best[d][1] ||
    (result[2] > (best[d][2] || 0) &&
      result[0] === best[d][0] &&
      result[1] === best[d][1])
  )
    best[d] = result;
  if (result[1] && !a.paid.includes(id)) a.paid.push(id);
}
export const answers = (t) => t.cap?.split("/") || [];
export function makeQuestion(l, t, d, i) {
  const type = l.section.type;
  let mode = type,
    field = "name",
    prompt = "";
  if (type === "flags") {
    prompt = "De quin país és aquesta bandera?";
    if (d < 2 && i % 2) {
      mode = "chooseFlag";
      prompt = "Tria la bandera.";
    }
  }
  if (type === "caps") {
    mode =
      d === 2
        ? "write"
        : d === 1 && i % 3 === 2
          ? "match"
          : i % 2
            ? "reverse"
            : "capital";
    field = mode === "reverse" ? "name" : "cap";
    const place =
      t.r === "co"
        ? "comarca"
        : t.r === "sp"
          ? "província"
          : t.r === "cc"
            ? "comunitat o ciutat"
            : "país";
    prompt =
      mode === "reverse"
        ? "A quin territori correspon " + answers(t)[0] + "?"
        : mode === "match"
          ? "Relaciona cada territori amb la capital."
          : t.id === "NR" || t.id === "cc7"
            ? "Seu del govern · " + t.name
            : t.id === "PS"
              ? "Seu administrativa de Palestina?"
              : "Capital · " + t.name + "?";
  }
  if (type === "caps" && ["NR", "cc7", "PS"].includes(t.id)) {
    field = "cap";
    mode = "write";
    prompt =
      t.id === "cc7"
        ? "On té la seu la Junta de Castella i Lleó?"
        : t.id === "NR"
          ? "Seu del govern de Nauru?"
          : "Seu administrativa de Palestina?";
  }
  if (type === "identify") prompt = "Com es diu el territori groc?";
  if (type === "photo") {
    const variant = (i + d) % 4;
    field = ["name", "city", "country", "country"][variant];
    mode =
      variant === 3
        ? "locate"
        : variant === 2 && d === 1
          ? "photoMatch"
          : "photo";
    prompt = [
      "Quin monument és?",
      "A quina ciutat o municipi és?",
      "A quin país és?",
      "Situa el país al mapa.",
    ][variant];
    if (mode === "photoMatch") prompt = "Relaciona els monuments i els països.";
  }
  if (type === "land") {
    mode = i % 2 ? "locate" : "land";
    prompt = mode === "land" ? "Què marca el punt?" : "Situa " + t.name + ".";
  }
  const get = (v) =>
    field === "cap"
      ? answers(v)[0]
      : field === "country"
        ? geo[v.country].name
        : v[field];
  const answer = get(t);
  const pool =
    type === "photo"
      ? monuments
      : type === "land"
        ? l.section.levels.at(-1).ids
        : ids(t.r);
  const options = shuffle([
    answer,
    ...shuffle(
      new Set(pool.map((k) => get(items[k])).filter((x) => x !== answer)),
    ).slice(0, d ? 3 : 1),
  ]);
  return { mode, prompt, answer, options, field };
}
export function correct(t, q, v) {
  const aliases = {
    US: ["Estats Units d’Amèrica", "USA", "EUA", "Estados Unidos", "United States"],
    ES: ["España", "Spain"],
    GB: ["United Kingdom", "Reino Unido"],
    FR: ["France", "Francia"],
    DE: ["Germany", "Alemania", "Deutschland"],
    IT: ["Italy", "Italia"],
    GR: ["Greece", "Grecia"],
    NL: ["Netherlands", "Holanda"],
    JP: ["Japón", "Japan"],
    CN: ["China"],
  };
  return [
    q.answer,
    ...(q.field === "name" && t.flag ? aliases[t.id] || [] : []),
    ...(q.field === "cap" ? answers(t) : []),
  ].some(
    (a) => accepts(v, a) || accepts(v, a.replace(/^(el |la |les |l’)/i, "")),
  );
}
export function academyStats(s) {
  const out = {};
  for (const g of Object.keys(games)) {
    const list = sections(g);
    for (const x of list) out[x.id] = +passed(s, x.levels.at(-1));
    out[g] = +list.every((x) => out[x.id]);
  }
  out.all = +Object.keys(games)
    .filter((g) => g !== "mystery")
    .every((g) => out[g]);
  return out;
}
