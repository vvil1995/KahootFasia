const profile = sessionStorage.getItem("fasiaVerseProfileId");
const storageKey = "fv_fasiadoku_" + (profile || "guest");
function read() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}
const progress = { levels: 0, drafts: {}, ...read() };
function save() {
  progress.levels = Math.max(progress.levels, read().levels || 0);
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    document.getElementById("warning").textContent =
      "No es pot desar en aquest dispositiu.";
  }
}
const endpoint =
  "https://gzbvcxputhkyunemxzjm.supabase.co/rest/v1/profiles?id=eq." +
  encodeURIComponent(profile) +
  "&role=eq.student&select=coins,challenge_state";
async function request(filter = "", body) {
  const res = await fetch(endpoint + filter, {
    method: body ? "PATCH" : "GET",
    headers: {
      apikey: "sb_publishable_z4HQxyjRZCoczb-o276Qvw_FKiGXQJu",
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!res.ok) throw Error(res.status);
  return (await res.json())[0];
}
// Sequential unlocks make the highest paid level a complete reward ledger.
// Compare both counters and update both in one request, including after a lost response.
async function sync() {
  const status = document.getElementById("status");
  if (!profile) {
    status.textContent =
      "Pràctica local · Entra des de Fàsia Verse per guanyar monedes.";
    return;
  }
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const row = await request();
      const state = row.challenge_state || {};
      const old = state.stats?.fasiadoku?.levels;
      const paid = old ?? 0;
      progress.levels = Math.max(progress.levels, paid);
      save();
      let result = row;
      if (progress.levels > paid) {
        state.stats ??= {};
        state.stats.fasiadoku = {
          ...state.stats.fasiadoku,
          levels: progress.levels,
        };
        const filter =
          "&coins=" +
          (row.coins == null ? "is.null" : "eq." + row.coins) +
          "&challenge_state->stats->fasiadoku->>levels=" +
          (old == null ? "is.null" : "eq." + paid);
        result = await request(filter, {
          coins: Number(row.coins || 0) + progress.levels - paid,
          challenge_state: state,
        });
        if (!result) continue;
      }
      status.textContent = "🪙 " + result.coins + " · Progrés desat";
      return;
    }
  } catch {}
  status.textContent = "Sincronització pendent · Torna-ho a provar";
}
