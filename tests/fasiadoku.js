const assert = require("node:assert/strict");
const puzzle = require("node:vm").runInNewContext(
  require("node:fs").readFileSync("games/fasiadoku/sudoku.js", "utf8") +
    "; puzzle",
);
const boards = new Set();
for (const n of [4, 6, 9]) {
  let holes = 0;
  for (let level = 1; level <= 100; level++) {
    const { board, solution } = puzzle(n, level);
    boards.add(board.join(""));
    const width = n === 4 ? 2 : 3,
      height = n === 9 ? 3 : 2;
    const groups = Array.from({ length: 3 * n }, () => new Set());
    const cells = board.map((_, i) => {
      const x = i % n,
        y = Math.floor(i / n);
      return [
        groups[x],
        groups[n + y],
        groups[2 * n + Math.floor(y / height) * height + Math.floor(x / width)],
      ];
    });
    const empty = [];
    board.forEach((v, i) => {
      if (!v) return empty.push(i);
      for (const g of cells[i]) {
        assert(!g.has(v));
        g.add(v);
      }
    });
    assert(empty.length >= holes);
    holes = empty.length;
    let count = 0;
    function solve(rest) {
      if (!rest.length) {
        assert.equal(board.join(""), solution.join(""));
        count++;
        return;
      }
      const options = (i) =>
        Array.from({ length: n }, (_, k) => k + 1).filter((v) =>
          cells[i].every((g) => !g.has(v)),
        );
      const [i, choices] = rest
        .map((i) => [i, options(i)])
        .sort((a, b) => a[1].length - b[1].length)[0];
      for (const v of choices) {
        board[i] = v;
        cells[i].forEach((g) => g.add(v));
        solve(rest.filter((j) => j !== i));
        cells[i].forEach((g) => g.delete(v));
      }
    }
    solve(empty);
    assert.equal(count, 1);
  }
}
assert.equal(boards.size, 300);
console.log("300 taulers diferents amb solució única");
