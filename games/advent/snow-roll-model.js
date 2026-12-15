"use strict";

const snowRollLevels = [
  { title: "El cap", rows: 11, speed: 11, spacing: 30, target: 8, radius: .17 },
  { title: "El cos", rows: 15, speed: 14, spacing: 29, target: 12, radius: .22 },
  { title: "La base", rows: 19, speed: 17, spacing: 28, target: 16, radius: .27 },
];

function createSnowRoll(level, random = Math.random) {
  const config = snowRollLevels[level], rows = [];
  let lane = 0;
  for (let i = 0; i < config.rows; i++) {
    // The snowy corridor moves at most one lane between rows.
    const options = [-1, 0, 1].filter(n => Math.abs(n - lane) <= 1);
    lane = options[Math.floor(random() * options.length)];
    const items = [{ lane, kind: i % 4 === 2 ? "abundant" : "neu" }];
    const sides = [-1, 0, 1].filter(n => n !== lane);
    if (random() < .5) sides.reverse();
    const hazards = ["roca", "tronc", "avet"];
    if (level || i % 3 !== 0) items.push({lane:sides[0], kind:hazards[i % 3]});
    if (level === 2 || i % 3 === 1) {
      items.push({lane:sides[1], kind:level === 2 && i % 3 === 0 ? hazards[(i+1)%3] : "bare"});
    }
    rows.push({ at: 36 + i * config.spacing, items });
  }
  const length = rows[rows.length-1].at + 16;
  const state = { x:0, distance:0, snow:0, lives:3, next:0, outcome:"" };
  const radius = () => config.radius + .12 * Math.min(1, state.snow/config.target);
  function step(dt, steer) {
    if (state.outcome) return;
    state.x = Math.max(-1.22, Math.min(1.22, state.x + steer * (2.1-radius()) * dt));
    state.distance = Math.min(length, state.distance + config.speed * dt);
    const row = rows[state.next];
    let event;
    if (row && state.distance >= row.at) {
      state.next++;
      const extents = { tronc:.37, roca:.25, avet:.23, neu:.30, abundant:.43, bare:.42 };
      const contacts = row.items.filter(item => Math.abs(state.x-item.lane) <= radius()+extents[item.kind]);
      if (contacts.some(item => ["tronc","roca","avet"].includes(item.kind))) {
        state.lives--;
        state.snow = Math.max(0,state.snow-2);
        event = "hit";
      } else {
        const pickup = contacts.find(item => item.kind === "neu" || item.kind === "abundant");
        if (pickup) {
          state.snow = Math.min(config.target,state.snow + (pickup.kind === "abundant" ? 3 : 1));
          event = "collect";
        }
      }
    }
    if (!state.lives) state.outcome = "lives";
    else if (state.distance === length) state.outcome = state.snow >= config.target ? "won" : "small";
    return event;
  }
  return {config,rows,length,state,radius,step};
}
