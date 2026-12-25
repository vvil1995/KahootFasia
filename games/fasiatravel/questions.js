import { group, regions, stops } from "./missions.js";
import { shuffle } from "./engine.js";
export const categories = {
  capital: "Capitals",
  map: "Mapes",
  photo: "Monuments",
  culture: "Cultura",
  land: "Geografia física",
  flag: "Banderes",
  language: "Idiomes",
  county: "Comarques",
};
export function bank(t) {
  const list = [];
  const add = (cat, field, prompt, why, mode = "", pool = stops) =>
    list.push({
      id: t.id + "." + cat + "." + field + "." + mode,
      key: t.id + "." + cat,
      cat,
      t,
      prompt,
      answer: t[field],
      why,
      mode,
      pool: pool.map((v) => v[field]),
    });
  const area = ["comunitat", "província", "país"][t.r],
    local = group(t.r);
  const cap = t.capital + " és la capital de " + t.name + ".";
  add(
    "capital",
    "capital",
    "Quina és la capital de " + t.name + "?",
    cap,
    "write",
    local,
  );
  add(
    "capital",
    "name",
    "A quina " +
      (t.r === 2 ? "zona" : area) +
      " correspon la capital " +
      t.capital +
      "?",
    cap,
    "",
    local,
  );
  const pos =
    t.name + " · " + regions[t.r].name + ". Fixa’t en la forma i la posició.";
  if (t.r !== 1)
    add(
      "capital",
      "name",
      "Relaciona cada capital amb el seu territori.",
      cap,
      "pair",
      local,
    );
  add("map", "name", "Toca " + t.name + " al mapa.", pos, "map", local);
  add("map", "name", "Quin territori està destacat?", pos, "highlight", local);
  add(
    "map",
    "name",
    "Arrossega el nom o toca el territori.",
    pos,
    "drag",
    local,
  );
  const info =
    t.monument + " · " + t.city + ", " + (t.r === 2 ? t.name : "Espanya") + ".";
  add("photo", "monument", "Quin monument veus?", info, "photo");
  add("photo", "city", "A quina ciutat som?", info, "photo");
  add("photo", "name", "Quin territori visites?", info, "photo", local);

  const food =
    "A " + t.name + " és típic aquest plat o producte: " + t.food + ".";
  add("culture", "food", "Quina especialitat tastem a " + t.name + "?", food);
  add(
    "culture",
    "name",
    "On recollim aquest record: " + t.gift + "?",
    t.name + ". " + t.story,
    "",
    local,
  );
  add(
    "culture",
    "animal",
    "Quin animal apareix a la fitxa de " + t.name + "?",
    t.animal + " · " + t.name + ". " + t.fact,
  );
  add(
    "land",
    "land",
    "Quin " +
      (t.type === "serra" ? "accident geogràfic" : t.type) +
      " destaca a la fitxa de " +
      t.name +
      "?",
    t.name + " · " + t.type + " " + t.land + ". " + t.fact,
  );
  const physical = {
    mad: [
      "Quina serra és al nord-oest de Madrid?",
      "Guadarrama",
      "Pirineus",
      "Alps",
      "Tramuntana",
    ],
    and: [
      "En quina província hi ha el desert de Tabernas?",
      "Almeria",
      "Granada",
      "Sevilla",
      "Cadis",
    ],
    gal: [
      "Què és una ria?",
      "Una vall inundada pel mar",
      "Un cim",
      "Una illa",
      "Un desert",
    ],
    bal: [
      "Quina és l’illa més gran de les Balears?",
      "Mallorca",
      "Menorca",
      "Eivissa",
      "Formentera",
    ],
    bcn: [
      "Quina muntanya destaca per les agulles de roca?",
      "Montserrat",
      "Olimp",
      "Mont Blanc",
      "Pica d’Estats",
    ],
    gir: [
      "Quina serralada acaba al cap de Creus?",
      "Pirineus",
      "Alps",
      "Apenins",
      "Andes",
    ],
    tar: [
      "Quin mar rep l’aigua del delta de l’Ebre?",
      "Mediterrani",
      "Bàltic",
      "Roig",
      "Negre",
    ],
    lle: [
      "A quina comarca hi ha la Pica d’Estats?",
      "Pallars Sobirà",
      "Gironès",
      "Segrià",
      "Barcelonès",
    ],
    fr: [
      "De quina serralada forma part el Mont Blanc?",
      "Alps",
      "Apenins",
      "Pirineus",
      "Andes",
    ],
    pt: ["Quin oceà banya Portugal?", "Atlàntic", "Pacífic", "Índic", "Àrtic"],
    it: [
      "Quina serralada recorre la península Itàlica?",
      "Apenins",
      "Pirineus",
      "Atles",
      "Urals",
    ],
    gr: [
      "Quin mar separa Grècia i Turquia?",
      "Egeu",
      "Bàltic",
      "Carib",
      "Roig",
    ],
    gb: [
      "Què és la Gran Bretanya?",
      "Una illa",
      "Un riu",
      "Una península",
      "Una serralada",
    ],
    de: [
      "On és la Selva Negra dins d’Alemanya?",
      "Sud-oest",
      "Nord",
      "Est",
      "Nord-est",
    ],
  }[t.id];
  if (physical)
    list.push({
      id: t.id + ".land.physical",
      key: t.id + ".land",
      cat: "land",
      t,
      prompt: physical[0],
      answer: physical[1],
      why: t.fact,
      pool: physical.slice(1),
    });
  if (t.county) {
    add(
      "county",
      "county",
      "De quina comarca és capital " + t.capital + "?",
      t.capital + " · " + t.county + ".",
      "",
      local,
    );
    add(
      "county",
      "capital",
      "Capital de la comarca: " + t.county,
      t.capital + " · " + t.county + ".",
      "write",
      local,
    );
  }
  if (t.r === 2) {
    add(
      "language",
      "language",
      "Quin idioma és habitual a " + t.capital + "?",
      t.capital + " · " + t.language + ".",
      "",
      local,
    );
    add(
      "language",
      "name",
      "On es parla principalment " + t.language + "?",
      t.name + " · " + t.language + ".",
      "",
      local,
    );
    add(
      "flag",
      "name",
      "De quin país és aquesta bandera?",
      t.name + " · " + t.capital + ".",
      "flag",
      local,
    );
    add(
      "flag",
      "name",
      "Tria la bandera de " + t.name + ".",
      t.name + " · " + t.capital + ".",
      "flags",
      local,
    );
    add(
      "flag",
      "name",
      "Relaciona cada bandera amb el seu país.",
      t.name + " · " + t.capital + ".",
      "pair",
      local,
    );
  }
  return list;
}
export function generate(targets, filter = "", size = 10) {
  const pool = shuffle(
    targets.flatMap(bank).filter((q) => !filter || q.cat === filter),
  );
  if (!pool.length) return [];
  const selected = [],
    types = new Set();
  for (const q of pool)
    if (!types.has(q.cat)) {
      types.add(q.cat);
      selected.push(q);
    }
  const deck = shuffle(
    [...selected, ...pool.filter((q) => !selected.includes(q))].slice(0, size),
  );
  return Array.from({ length: size }, (_, i) => deck[i % deck.length]);
}
export function choices(q, difficulty) {
  return shuffle([
    q.answer,
    ...shuffle(new Set(q.pool.filter((x) => x !== q.answer))).slice(
      0,
      difficulty ? 3 : 1,
    ),
  ]);
}
