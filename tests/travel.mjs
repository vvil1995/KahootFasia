import assert from "node:assert/strict";
import {
  catalog,
  countries,
  items,
  openLevel,
  passed,
  score,
  record,
  makeQuestion,
  correct,
  sections,
} from "../games/fasiatravel/academy.js";
assert.equal(new Set(countries).size, 195);
for (const k of countries)
  assert(items[k].path && items[k].flag && items[k].cap);
const s = {};
for (const sec of catalog) {
  const last = sec.levels.at(-1);
  if (sec.levels.length > 1) {
    const all = sec.levels.slice(0, -1).flatMap((l) => l.ids);
    assert.deepEqual(all, last.ids);
    assert.equal(new Set(all).size, all.length);
    assert(!openLevel(s, last));
  }
  if (["flags", "caps", "build"].includes(sec.game)) {
    const ref = sections("flags").find((x) => x.region === sec.region);
    sec.levels.forEach((l, i) =>
      assert.deepEqual(new Set(l.ids), new Set(ref.levels[i].ids)),
    );
  }
  for (const l of sec.levels) {
    assert(openLevel(s, l));
    assert(!passed(s, l));
    for (const d of [0, 1, 2]) {
      l.ids.forEach((k, i) => {
        const t = items[k],
          q = makeQuestion(l, t, d, i);
        assert(q.answer && correct(t, q, q.answer));
        assert.equal(q.options.length, d ? 4 : 2);
      });
      record(s, l, d, score(10, 10, 0), []);
      record(s, l, d, score(2, 10, 0), []);
      assert.equal(s.academy.best[l.id][d][1], 3);
    }
    assert(passed(s, l));
  }
}
assert.equal(s.academy.paid.length, catalog.flatMap((x) => x.levels).length);
assert.deepEqual(
  [7, 8, 9, 10].map((n) => score(n, 10, 0)[1]),
  [0, 1, 2, 3],
);
assert.equal(score(10, 10, 1)[1], 2);
console.log("Travel catalog OK");
