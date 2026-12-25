import { group, stops } from "./missions.js";
import { shuffle } from "./engine.js";
export const categories = {
  flag: "Banderes",
  map: "Mapes",
  capital: "Capitals",
  photo: "Monuments",
};
export function bank(t) {
  const list = [];
  function add(
    cat,
    mode,
    prompt,
    answer,
    why,
    pool = group(t.r).map((v) => v.name),
  ) {
    list.push({
      id: t.id + "." + cat + "." + mode,
      key: t.id + "." + cat,
      t,
      cat,
      mode,
      prompt,
      answer,
      why,
      pool,
    });
  }
  const label = t.name + " · " + t.capital;
  add(
    "map",
    "map",
    "Toca " + t.name + " al mapa.",
    t.name,
    t.name + " és la zona groga.",
  );
  add(
    "map",
    "highlight",
    "Quin territori està pintat de groc?",
    t.name,
    t.name + " és la zona groga.",
  );
  if (t.r === 2) {
    add(
      "flag",
      "flag",
      "De quin país és aquesta bandera?",
      t.name,
      "És la bandera de " + t.name + ".",
    );
    add(
      "flag",
      "flags",
      "Tria la bandera de " + t.name + ".",
      t.name,
      "És la bandera de " + t.name + ".",
    );
    add(
      "capital",
      "write",
      "Quina és la capital de " + t.name + "?",
      t.capital,
      label,
      group(2).map((v) => v.capital),
    );
    add(
      "capital",
      "country",
      t.capital + " és la capital de quin país?",
      t.name,
      label,
    );
  }
  if (["fr", "it", "bcn", "gb", "gr", "and"].includes(t.id)) {
    add(
      "photo",
      "photo",
      "Quin monument veus?",
      t.monument,
      t.monument + " · " + t.city,
      stops
        .filter((v) => ["fr", "it", "bcn", "gb", "gr", "and"].includes(v.id))
        .map((v) => v.monument),
    );
  }
  return list;
}
export function generate(targets, filter = "", size = 10) {
  const pool = targets
    .flatMap(bank)
    .filter((q) => (filter ? q.cat === filter : q.cat !== "photo"));
  if (!pool.length) return [];
  const deck = [];
  while (deck.length < size) {
    const cycle = shuffle(pool);
    while (cycle.length && deck.length < size) {
      const idx = cycle.findIndex((q) => q.t !== deck.at(-1)?.t);
      deck.push(cycle.splice(Math.max(idx, 0), 1)[0]);
    }
  }
  return deck;
}
export function choices(q, difficulty) {
  return shuffle([
    q.answer,
    ...shuffle(q.pool.filter((x) => x !== q.answer)).slice(
      0,
      difficulty ? 3 : 1,
    ),
  ]);
}
