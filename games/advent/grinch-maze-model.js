"use strict";

// P = Grinch, E = casa d'un elf, . = regal, C = bastó de caramel.
const adventGrinchLevels = [
  { speed: 2.8, pursuit: 1.65, rows: [
    "###########",
    "#P . C . E#",
    "# ### ### #",
    "#.  . .  .#",
    "# ### ### #",
    "#C .   . C#",
    "###########",
  ] },
  { speed: 3.15, pursuit: 2.05, rows: [
    "#############",
    "#P .   .   C#",
    "# ## ### ## #",
    "#.  . E .  .#",
    "### # # # ###",
    "#C  .   .  .#",
    "# ### # ### #",
    "#.  . E .  C#",
    "#############",
  ] },
  { speed: 3.5, pursuit: 2.45, rows: [
    "#################",
    "#P .  . C .   .E#",
    "# ### # # # ### #",
    "#.  . # . # .  C#",
    "### # ### ### # #",
    "#.  .  E   .  . #",
    "# ### ## ## ### #",
    "#C  .  . .  .  .#",
    "# # ### # ### # #",
    "#. .  . E .   .C#",
    "#################",
  ] },
];

function createGrinchMaze(level) {
  const { rows, speed, pursuit } = adventGrinchLevels[level];
  const width = rows[0].length, cells = rows.join("");
  const directions = [-width, 1, width, -1];
  const gifts = new Set(), canes = new Set(), homes = [];
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] === ".") gifts.add(i);
    if (cells[i] === "C") canes.add(i);
    if (cells[i] === "E") homes.push(i);
  }
  const total = gifts.size;
  const actor = cell => ({ cell, dest: cell, progress: 0, dir: 0 });
  const state = { player: null, elves: [], lives: 3, power: 0, started: false, desired: 0, outcome: "" };
  function reset() {
    state.player = actor(cells.indexOf("P"));
    state.elves = homes.map((home, i) => ({ ...actor(home), home, wait: 1.5 + i * .65, captured: false }));
    state.power = 0;
    state.desired = 0;
    state.started = false;
    state.outcome = "";
  }
  reset();
  const open = cell => cell >= 0 && cell < cells.length && cells[cell] !== "#";
  // A breadth-first distance map, as in El bosc encantat, follows corridors around walls.
  function distances(from) {
    const dist = new Int16Array(cells.length).fill(-1), queue = [from];
    dist[from] = 0;
    for (let i = 0; i < queue.length; i++) {
      for (const dir of directions) {
        const to = queue[i] + dir;
        if (open(to) && dist[to] < 0) { dist[to] = dist[queue[i]] + 1; queue.push(to); }
      }
    }
    return dist;
  }
  function reverse(a) {
    if (a.dest === a.cell) return;
    [a.cell, a.dest] = [a.dest, a.cell];
    a.progress = 1 - a.progress;
    a.dir = -a.dir;
  }
  function steer(direction) {
    const dir = directions[direction];
    if (!dir || state.outcome) return;
    const p = state.player;
    if (p.dir === -dir) reverse(p);
    state.desired = dir;
    if (open(p.cell + dir)) state.started = true;
  }
  function position(a) {
    return {
      x: a.cell % width + ((a.dest % width) - (a.cell % width)) * a.progress,
      y: Math.floor(a.cell / width) + (Math.floor(a.dest / width) - Math.floor(a.cell / width)) * a.progress,
    };
  }
  // Spend movement in tile units and carry leftover distance into the next corridor.
  function move(a, distance, choose, arrived) {
    while (distance > 1e-8) {
      if (a.cell === a.dest) {
        const dir = choose();
        if (!dir || !open(a.cell + dir)) break;
        a.dir = dir;
        a.dest = a.cell + dir;
      }
      const step = Math.min(distance, 1 - a.progress);
      a.progress += step;
      distance -= step;
      if (a.progress >= 1 - 1e-8) {
        a.cell = a.dest;
        a.progress = 0;
        if (arrived) arrived(a.cell);
        if (state.outcome) return;
      }
    }
  }
  function step(dt, sound) {
    if (!state.started || state.outcome) return;
    const p = state.player;
    state.power = Math.max(0, state.power - dt);
    move(p, speed * dt, () => open(p.cell + state.desired) ? state.desired : p.dir, cell => {
      if (canes.delete(cell)) {
        state.power = 5;
        for (const elf of state.elves) reverse(elf);
        sound("cane");
      }
      if (gifts.delete(cell)) {
        sound("gift");
        if (!gifts.size) { state.outcome = "won"; sound("won"); }
      }
    });
    if (state.outcome) return;
    const playerPos = position(p);
    let dist;
    for (const elf of state.elves) {
      if (elf.wait > 0) {
        elf.wait = Math.max(0, elf.wait - dt);
        if (!elf.wait && Math.hypot(playerPos.x - elf.home % width, playerPos.y - Math.floor(elf.home / width)) < 1.2) elf.wait = .35;
        continue;
      }
      elf.captured = false;
      move(elf, pursuit * (state.power ? .76 : 1) * dt, () => {
        dist ||= distances(p.cell);
        let options = directions.filter(d => open(elf.cell + d));
        if (!state.power && options.length > 1) options = options.filter(d => d !== -elf.dir);
        const value = d => dist[elf.cell + d] * (state.power ? -1 : 1);
        const best = Math.min(...options.map(value));
        const tied = options.filter(d => value(d) === best);
        return tied[Math.floor(Math.random() * tied.length)];
      });
      const e = position(elf);
      if (Math.hypot(playerPos.x - e.x, playerPos.y - e.y) >= .64) continue;
      if (state.power > 0) {
        Object.assign(elf, actor(elf.home), { wait: 3, captured: true });
        sound("capture");
      } else {
        state.lives--;
        state.outcome = state.lives ? "hit" : "retry";
        sound("hit");
        return;
      }
    }
  }
  return { rows, width, gifts, canes, total, state, reset, position, steer, step };
}
