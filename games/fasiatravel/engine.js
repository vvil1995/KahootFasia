import { stops, group, regions } from "./missions.js";
export const shuffle = (a) => {
  let b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
export const stars = (n, h) =>
  n === 10 && !h ? 3 : n >= 9 ? 2 : n >= 8 ? 1 : 0;
export const complete = (s, r) =>
  !!group(r).length && group(r).every((t) => s.best[t.id]?.stars);
export const unlocked = (s, r) => r < 3 && (!r || complete(s, r - 1));
export function stats(s) {
  const wins = Object.values(s.best).filter((x) => x.stars);
  return {
    visits: s.visits.length,
    master: wins.filter((x) => x.stars === 3).length,
    regions: regions.filter((x) => complete(s, x.r)).length,
    flags: s.flags.length,
    capitals: s.capitals.length,
    gifts: wins.length,
    daily: s.solved,
  };
}
const normalize = (x) =>
  x
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]/g, "");
export function accepts(input, target) {
  let a = normalize(input),
    b = normalize(target);
  if (a === b) return true;
  if (stops.some((t) => [t.name, t.capital].some((x) => normalize(x) === a)))
    return false;
  if (b.length < 5) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let c of a) {
    let prev = row;
    row = [prev[0] + 1];
    for (let i = 1; i <= b.length; i++)
      row.push(
        Math.min(
          row[i - 1] + 1,
          prev[i] + 1,
          prev[i - 1] + Number(c !== b[i - 1]),
        ),
      );
  }
  return row[b.length] <= 1;
}
