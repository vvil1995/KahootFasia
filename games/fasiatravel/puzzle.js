import geo from "./geo/catalog.js";
import maps from "./geo/maps.js";
export function board(
  t,
  { active = [], done = [], d = 1, highlight = false, build = false } = {},
) {
  const parts = Object.values(geo).filter((x) => x.r === t.r);
  const paths = parts
    .map((x) => {
      const fixed = done.includes(x.id),
        inPlay = active.includes(x.id);
      const color =
        highlight && x.id === t.id
          ? "#ffd145"
          : fixed
            ? "#087851"
            : inPlay
              ? "#fff5ce"
              : "#a7b3b7";
      return (
        '<path d="' +
        x.path +
        '" style="fill:' +
        color +
        ";stroke:" +
        (d === 2 && build && inPlay && !fixed ? color : "#354653") +
        ';stroke-width:1px"/>'
      );
    })
    .join("");
  const labels =
    d === 0 && build
      ? parts
          .filter((x) => active.includes(x.id))
          .map(
            (x) => `<text x="${x.x}" y="${x.y}" class="label">${x.name}</text>`,
          )
          .join("")
      : "";
  return `<svg class="terrain" viewBox="0 0 1000 620">${paths}${labels}${highlight ? `<circle cx="${t.x}" cy="${t.y}" r="11" fill="#ffb400" stroke="black" stroke-width="3"/>` : ""}</svg>`;
}
export function location(t, show) {
  if (t.country) return board(geo[t.country], { highlight: show });
  const cat = t.r === "cat";
  const x = cat ? ((t.x - 0.1) / 3.4) * 1000 : ((t.x + 180) / 360) * 1000;
  const y = cat ? ((43 - t.y) / 2.6) * 560 : ((90 - t.y) / 180) * 560;
  return `<svg class="terrain" viewBox="0 0 1000 560" data-x="${x}" data-y="${y}">${Object.values(
    cat ? maps.sp : maps.world,
  )
    .map((path) => '<path d="' + path + '"/>')
    .join(
      "",
    )}${show ? `<circle cx="${x}" cy="${y}" r="13" fill="#dc3228" stroke="white" stroke-width="4"/>` : ""}</svg>`;
}
export function mount(t, build, d, finish, failed) {
  const frame = document.querySelector(".viewport"),
    svg = frame.querySelector("svg");
  let zoom = 1,
    drag,
    locked = false;
  const target = geo[t.country] || t;
  const pos = (x, y) =>
    new DOMPoint(x, y).matrixTransform(svg.getScreenCTM().inverse());
  const piece = document.querySelector("#piece");
  const draw = () => {
    if (!piece) return;
    const k = svg.getScreenCTM().a;
    const [x, y, a, b] = t.box;
    const small = Math.max(a - x, b - y) * k < 32;
    piece.classList.toggle("tiny", small);
    document.querySelector("#detail").innerHTML = small
      ? `<svg width="66" height="56" viewBox="${x - 0.1} ${y - 0.1} ${a - x + 0.2} ${b - y + 0.2}"><path d="${t.path}"/></svg><small>Ampliació</small>`
      : "";
    piece.innerHTML = `<svg width="${(a - x) * k + 2}" height="${(b - y) * k + 2}" viewBox="${x - 1 / k} ${y - 1 / k} ${a - x + 2 / k} ${b - y + 2 / k}"><path d="${t.path}" style="fill:#ffb824;stroke:#482700;stroke-width:2px"/></svg>`;
  };
  function resize(value) {
    const cx = (frame.scrollLeft + frame.clientWidth / 2) / svg.clientWidth,
      cy = (frame.scrollTop + frame.clientHeight / 2) / svg.clientHeight;
    const factor = frame.clientWidth / 1000;
    const limit = piece
      ? Math.min(
          (frame.clientWidth * 0.85) / (t.box[2] - t.box[0]),
          (innerHeight * 0.28) / (t.box[3] - t.box[1]),
        ) / factor
      : 16;
    zoom = Math.max(1, Math.min(16, limit, value));
    svg.style.width = zoom * 100 + "%";
    frame.scrollLeft = cx * svg.clientWidth - frame.clientWidth / 2;
    frame.scrollTop = cy * svg.clientHeight - frame.clientHeight / 2;
    draw();
  }
  document.querySelector("#plus").onclick = () => resize(zoom * 2);
  document.querySelector("#minus").onclick = () => resize(zoom / 2);
  const focus = document.querySelector("#focusPiece");
  if (focus)
    focus.onclick = () => {
      resize(
        Math.max(
          2,
          Math.min(
            12,
            120 / Math.max(1, t.box[2] - t.box[0], t.box[3] - t.box[1]),
          ),
        ),
      );
      frame.scrollLeft = (t.x / 1000) * svg.clientWidth - frame.clientWidth / 2;
      frame.scrollTop = (t.y / 620) * svg.clientHeight - frame.clientHeight / 2;
    };
  let pan;
  frame.onpointerdown = (e) => {
    if (e.pointerType === "mouse" && zoom > 1)
      pan = [e.clientX, e.clientY, frame.scrollLeft, frame.scrollTop];
  };
  frame.onpointermove = (e) => {
    if (!pan || !e.buttons) return;
    if (Math.hypot(e.clientX - pan[0], e.clientY - pan[1]) > 5)
      frame.setPointerCapture(e.pointerId);
    frame.scrollLeft = pan[2] + pan[0] - e.clientX;
    frame.scrollTop = pan[3] + pan[1] - e.clientY;
  };
  frame.onpointerup = () => (pan = null);
  if (!build && t.path) return;
  if (!build) {
    svg.onclick = (e) => {
      if (locked) return;
      const p = pos(e.clientX, e.clientY);
      const x = +(svg.dataset.x ?? target.x),
        y = +(svg.dataset.y ?? target.y);
      const hit = t.country && new Path2D(target.path);
      const ok =
        (hit &&
          document
            .createElement("canvas")
            .getContext("2d")
            .isPointInPath(hit, p.x, p.y)) ||
        Math.hypot(p.x - x, p.y - y) <
          Math.max(14, [28, 18, 11][d] / svg.getScreenCTM().a);
      locked = true;
      finish(ok);
    };
    return;
  }
  draw();
  const observer = new ResizeObserver(() => {
    if (piece.isConnected) draw();
    else observer.disconnect();
  });
  observer.observe(frame);
  const reset = () => {
    piece.style.transform = "";
    drag = null;
  };
  piece.onpointerdown = (e) => {
    if (locked) return;
    piece.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY];
  };
  piece.onpointermove = (e) => {
    if (drag)
      piece.style.transform =
        "translate(" +
        (e.clientX - drag[0]) +
        "px," +
        (e.clientY - drag[1]) +
        "px)";
  };
  piece.onpointercancel = reset;
  piece.onpointerup = (e) => {
    if (!drag || locked) return;
    const r = piece.getBoundingClientRect(),
      [x, y, a, b] = t.box;
    const goal = new DOMPoint((x + a) / 2, (y + b) / 2).matrixTransform(
      svg.getScreenCTM(),
    );
    const dx = goal.x - r.left - r.width / 2,
      dy = goal.y - r.top - r.height / 2;
    if (Math.hypot(dx, dy) > [38, 24, 16][d]) {
      reset();
      failed();
      return;
    }
    locked = true;
    piece.style.visibility = "hidden";
    svg.insertAdjacentHTML(
      "beforeend",
      `<path d="${t.path}" style="fill:#087851"/>`,
    );
    finish(true);
  };
}
