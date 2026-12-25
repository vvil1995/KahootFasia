const travelChallenges = [
  ["visits", 3, "PASSOS PEL MÓN", "Visita 3 territoris."],
  ["master", 3, "CARTÒGRAF", "Domina 3 territoris amb tres estrelles."],
  ["regions", 1, "PRIMER SEGELL", "Completa una regió."],
  ["flags", 4, "VEXIL·LÒLEG", "Identifica 4 banderes diferents."],
  ["capitals", 8, "DE CAPITAL EN CAPITAL", "Encerta 8 capitals diferents."],
  ["gifts", 10, "COL·LECCIONISTA", "Aconsegueix 10 records."],
  ["daily", 3, "DETECTIU", "Resol 3 països misteriosos diaris."],
  ["master", 14, "GRAN EXPLORADOR", "Domina els 14 territoris."],
].map(([key, target, name, condition]) => ({
  id: "travel_" + key + "_" + target,
  area: "travel",
  stat: "travel." + key,
  target,
  name,
  condition,
  icon: "✈",
  reward: {
    type: "travel",
    label:
      target === 14
        ? "Avatar llegendari i marc pendents de publicació"
        : "Fita del passaport",
  },
}));
// Badge ownership stays separate from future avatar and frame entitlements.
function travelNotifications(state) {
  let changed = false;
  if (!state.travelNewsQueued) {
    state.travelNewsQueued = true;
    challengeQueue(state, {
      kind: "travelNews",
      title: "NOU JOC: FÀSIA TRAVEL!",
      icon: "✈",
      image: "games/fasiatravel/assets/interficie/logo.webp",
      text: "Prepara la maleta, agafa el passaport i descobreix el món amb els animals de Fàsia Verse! Viatja, supera reptes, col·lecciona records i converteix-te en un gran explorador.",
    });
    changed = true;
  }
  for (const c of travelChallenges) {
    if (
      challengeGetStat(state, c.stat) < c.target ||
      state.completed.includes(c.id)
    )
      continue;
    state.completed.push(c.id);
    challengeQueue(state, {
      kind: "challenge",
      icon: c.icon,
      title: c.name,
      text: c.condition,
      special: c.reward.label,
    });
    changed = true;
  }
  return changed;
}
