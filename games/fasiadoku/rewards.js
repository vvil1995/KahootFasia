// The campaign only unlocks the next level. Replays never advance this counter.
function dokuAwards(profile) {
  const state = structuredClone(profile.challenge_state || {});
  const levels = state.stats?.fasiadoku?.levels || 0;
  const owned = new Set(profile.owned_skins || []);
  let changed = false;
  if (!state.dokuNewsQueued) {
    state.dokuNewsQueued = true;
    challengeQueue(state, {
      kind: "dokuNews",
      icon: "📖",
      title: "ELS 9 SAVIS DEL FÀSIA VERSE!",
      text: "Supera els temples de Fàsia Doku i aconsegueix els nou avatars exclusius. Seràs capaç de convertir-te en el Gran Savi?",
    });
    changed = true;
  }
  for (const s of savisDoku) {
    if (levels < s.target) break;
    state.completed ??= [];
    state.unlockedExclusives ??= [];
    if (
      !owned.has(s.asset) &&
      !state.unlockedExclusives.includes(s.asset) &&
      !state.pending?.some((item) => item.rewardId === s.asset)
    ) {
      challengeQueue(state, {
        kind: "challenge",
        icon: "🏆",
        title: s.name.toUpperCase() + "!",
        text: s.condition,
        special: "AVATAR EXCLUSIU · FÀSIA DOKU",
        rewardId: s.asset,
        image: s.image,
      });
    }
    if (!state.completed.includes(s.id)) {
      state.completed.push(s.id);
      changed = true;
    }
    if (!state.unlockedExclusives.includes(s.asset)) {
      state.unlockedExclusives.push(s.asset);
      changed = true;
    }
    if (!owned.has(s.asset)) {
      owned.add(s.asset);
      changed = true;
    }
  }
  return changed ? { challenge_state: state, owned_skins: [...owned] } : null;
}

// Commit ownership and queued notifications together. Retry on concurrent updates.
async function syncDokuAwards(profile) {
  if (profile?.role !== "student") return profile;
  const path =
    "profiles?id=eq." +
    encodeURIComponent(profile.id) +
    "&role=eq.student&select=id,role,challenge_state,owned_skins";
  for (let i = 0; i < 3; i++) {
    const patch = dokuAwards(profile);
    if (!patch) return profile;
    const filters = ["challenge_state", "owned_skins"].map(
      (key) =>
        key +
        "=" +
        (profile[key] == null
          ? "is.null"
          : "eq." + encodeURIComponent(JSON.stringify(profile[key]))),
    );
    const [updated] = await api(path + "&" + filters.join("&"), {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    if (updated) return updated;
    [profile] = await api(path);
    if (!profile) return null;
  }
  throw Error("No s’han pogut sincronitzar els savis");
}
