function puzzle(n, level) {
  const r = n === 9 ? 3 : 2,
    c = n / r;
  let seed = n * 10000 + level;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      let j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const range = (k) => Array.from({ length: k }, (_, i) => i);
  const rows = shuffle(range(c)).flatMap((g) =>
      shuffle(range(r)).map((i) => g * r + i),
    ),
    cols = shuffle(range(r)).flatMap((g) =>
      shuffle(range(c)).map((i) => g * c + i),
    ),
    symbols = shuffle(range(n));
  const solution = rows.flatMap((y) =>
    cols.map((x) => symbols[(y * c + Math.floor(y / r) + x) % n] + 1),
  );
  const board = solution.slice();
  function count(a) {
    let best = -1,
      opts;
    for (let i = 0; i < a.length; i++)
      if (!a[i]) {
        let y = Math.floor(i / n),
          x = i % n,
          used = new Set();
        for (let j = 0; j < n; j++) {
          used.add(a[y * n + j]);
          used.add(a[j * n + x]);
          used.add(
            a[
              (Math.floor(y / r) * r + Math.floor(j / c)) * n +
                Math.floor(x / c) * c +
                (j % c)
            ],
          );
        }
        let o = range(n)
          .map((v) => v + 1)
          .filter((v) => !used.has(v));
        if (!o.length) return 0;
        if (best < 0 || o.length < opts.length) {
          best = i;
          opts = o;
          if (o.length === 1) break;
        }
      }
    if (best < 0) return 1;
    let total = 0;
    for (let v of opts) {
      a[best] = v;
      total += count(a);
      a[best] = 0;
      if (total > 1) break;
    }
    return total;
  }
  let target = Math.round(n * n * (0.25 + (0.35 * (level - 1)) / 99)),
    removed = 0;
  for (let i of shuffle(range(n * n))) {
    let v = board[i];
    board[i] = 0;
    if (count(board.slice()) !== 1) board[i] = v;
    else if (++removed >= target) break;
  }
  return { board, solution, r, c };
}
