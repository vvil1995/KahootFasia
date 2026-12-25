import { academyStats } from "./academy.js";
import { stats } from "./engine.js";
export const pid = sessionStorage.getItem("fasiaVerseProfileId");
const base =
  "https://gzbvcxputhkyunemxzjm.supabase.co/rest/v1/profiles?role=eq.student";
const url =
  base +
  "&id=eq." +
  encodeURIComponent(pid) +
  "&select=challenge_state,coins,display_name,equipped_skin";
export async function request(path, body) {
  const res = await fetch(path, {
    method: body ? "PATCH" : "GET",
    headers: {
      apikey: "sb_publishable_z4HQxyjRZCoczb-o276Qvw_FKiGXQJu",
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw Error("perfil");
  return res.json();
}
export const ranking = () =>
  request(
    base +
      "&select=display_name,master:challenge_state->stats->travel->master&challenge_state->stats->travel->master=gt.0&order=challenge_state->stats->travel->master.desc&limit=30",
  );
const key = "ft-local-v1";
export let state, person;
const defaults = () => ({
  bag: "classica",
  best: {},
  visits: [],
  history: [],
  mistakes: [],
  flags: [],
  capitals: [],
  solved: 0,
  rounds: 0,
  correct: 0,
  total: 0,
});
export async function load() {
  person = pid ? (await request(url))[0] : { display_name: "Explorador local" };
  if (!person) throw Error("perfil");
  state = {
    ...defaults(),
    ...(pid
      ? person.challenge_state?.travel
      : JSON.parse(localStorage.getItem(key))),
  };
}
let tail = Promise.resolve();
export function update(fn) {
  const run = tail
    .catch(() => {})
    .then(async () => {
      if (!pid) {
        const s = structuredClone(state);
        fn(s);
        localStorage.setItem(key, JSON.stringify(s));
        state = s;
        return 0;
      }
      for (let i = 0; i < 3; i++) {
        const [p] = await request(url),
          cs = p.challenge_state || {},
          old = cs.travel;
        const s = { ...defaults(), ...structuredClone(old) };
        const before = s.academy?.paid.length || 0;
        fn(s);
        const coins = (s.academy?.paid.length || 0) - before;
        s.rev = (old?.rev || 0) + 1;
        cs.travel = s;
        cs.stats = {
          ...cs.stats,
          travel: { ...cs.stats?.travel, ...stats(s), ...academyStats(s) },
        };
        const body = { challenge_state: cs };
        if (coins) body.coins = Number(p.coins || 0) + coins;
        const eq = (x) => (x == null ? "is.null" : "eq." + x);
        const rows = await request(
          url +
            "&challenge_state->travel->>rev=" +
            eq(old?.rev) +
            "&coins=" +
            eq(p.coins),
          body,
        );
        if (rows.length) {
          state = s;
          person = rows[0];
          return coins;
        }
      }
      throw Error("conflicte");
    });
  tail = run;
  return run;
}
