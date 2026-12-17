const $ = (id) => document.getElementById(id),
  names = [
    "Hulk",
    "Lleó",
    "Panda",
    "Pop",
    "Serp",
    "Pingüí",
    "Tucà",
    "Ós polar",
    "Ximpanzé",
  ],
  files = "hulk lleo panda pop serp pingui tuca os-polar ximpanze".split(" ");
let n,
  level,
  p,
  values,
  selected = -1;
const key = () => level;
function show(id) {
  if (id === "game") document.body.dataset.temple = portals[temple];
  else delete document.body.dataset.temple;
  for (const section of document.querySelectorAll("section"))
    section.hidden = section.id !== id;
}
function img(v) {
  let a = document.createElement("img");
  a.src = `assets/animals/${files[v - 1]}.webp`;
  a.alt = names[v - 1];
  return a;
}
const portals = ["aprenent", "expert", "gran-savi"];
const titles = [
  "Temple de l’Aprenent",
  "Temple de l’Expert",
  "Temple del Gran Savi",
];
const sizes = [4, 6, 9];
let temple,
  page,
  solved = false;
function menu() {
  show("menu");
  const count = progress.levels;
  const next = savisDoku.find((s) => s.target > count);
  $("stats").textContent =
    count +
    " / 300 nivells · " +
    (next
      ? "Següent recompensa · " +
        next.name +
        " (" +
        count +
        "/" +
        next.target +
        ")"
      : "9 fites assolides");
  if (next) {
    const preview = new Image(44, 88);
    preview.src = "../../" + next.image;
    preview.alt = next.name;
    preview.style.cssText = "display:block;margin:8px auto";
    $("stats").append(preview);
  }
  $("modes").replaceChildren();
  titles.forEach((title, i) => {
    const b = document.createElement("button"),
      size = sizes[i],
      total = Math.min(100, Math.max(0, count - i * 100));
    b.disabled = count < i * 100;
    b.innerHTML = `<img class="portal" alt="" src="assets/temples/${portals[i]}.webp"><strong>${title}</strong><span>${size}×${size} · Nivells ${i * 100 + 1}–${i * 100 + 100}</span><progress max="100" value="${total}"></progress>${total} / 100<small>${b.disabled ? "🔒 Completa els 100 nivells del " + titles[i - 1] : total === 100 ? "✓ Completat" : "Obre el llibre ›"}</small>`;
    b.onclick = () => {
      temple = i;
      book(Math.min(9, Math.floor(total / 10)));
    };
    $("modes").append(b);
  });
}
function book(index) {
  show("book");
  page = index;
  $("title").textContent = titles[temple];
  $("page").textContent =
    "Pàgines " + (2 * page + 1) + " i " + (2 * page + 2) + " de 20";
  $("prev").disabled = !page;
  $("more").disabled = page === 9;
  $("pages").replaceChildren();
  for (let side = 0; side < 2; side++) {
    const leaf = document.createElement("div");
    for (let j = 1; j <= 5; j++) {
      const id = temple * 100 + page * 10 + side * 5 + j,
        b = document.createElement("button");
      b.disabled = id > progress.levels + 1;
      b.textContent =
        "Nivell " +
        id +
        " " +
        (b.disabled ? "🔒" : id <= progress.levels ? "✔" : "✦");
      b.className = b.disabled
        ? ""
        : id <= progress.levels
          ? "done"
          : "available";
      b.onclick = () => play(id);
      leaf.append(b);
    }
    $("pages").append(leaf);
  }
}
function turn(delta) {
  book(page + delta);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    $("pages").children[delta > 0 ? 0 : 1].animate(
      [
        { transform: "perspective(800px) rotateY(" + delta * 100 + "deg)" },
        { transform: "none" },
      ],
      350,
    );
}
function play(id) {
  solved = false;
  document.documentElement.style.setProperty("--n", sizes[temple]);
  start(sizes[temple], id);
}
function start(size, l) {
  n = size;
  level = l;
  p = puzzle(n, ((l - 1) % 100) + 1);
  values = progress.drafts[key()]?.slice() || p.board.slice();
  selected = -1;
  show("game");
  $("heading").textContent = `${n}×${n} · Nivell ${level}`;
  $("message").textContent = "";
  $("next").hidden = true;
  let pal = $("palette");
  pal.replaceChildren();
  for (let v = 1; v <= n; v++) {
    let b = document.createElement("button");
    b.append(img(v));
    b.onclick = () => put(v);
    pal.append(b);
  }
  $("check").disabled = false;
  render();
}
function render(errors = []) {
  let b = $("board");
  b.style.gridTemplateColumns = `repeat(${n},1fr)`;
  b.replaceChildren();
  values.forEach((v, i) => {
    let a = document.createElement("button");
    a.className =
      "cell" +
      (p.board[i] ? " fixed" : "") +
      (selected === i ? " selected" : "") +
      (errors.includes(i) ? " error" : "");
    if (i % n && (i % n) % p.c === 0) a.classList.add("block-left");
    if (i >= n && Math.floor(i / n) % p.r === 0) a.classList.add("block-top");
    a.setAttribute(
      "aria-label",
      `Fila ${Math.floor(i / n) + 1}, columna ${(i % n) + 1}: ${v ? names[v - 1] : "buida"}`,
    );
    if (v) a.append(img(v));
    a.disabled = !!p.board[i];
    a.onclick = () => {
      selected = i;
      render();
    };
    b.append(a);
  });
}
function put(v) {
  if (solved || selected < 0 || p.board[selected]) return;
  values[selected] = v;
  progress.drafts[key()] = values.slice();
  save();
  $("message").textContent = "";
  render();
}
$("play").onclick = menu;
$("back").onclick = () => show("home");
$("exit").onclick = () => book(page);
$("erase").onclick = () => put(0);
$("temples").onclick = menu;
$("prev").onclick = () => turn(-1);
$("more").onclick = () => turn(1);
$("verse").onclick = () => {
  if (profile) sessionStorage.setItem("fasiaVerseReturnToProfile", "1");
  location.href =
    "../../index.html" +
    (profile ? "?return=profile&profile=" + encodeURIComponent(profile) : "");
};
$("check").onclick = () => {
  if (solved) return;
  const errors = values.flatMap((v, i) =>
    v && v !== p.solution[i] ? [i] : [],
  );
  render(errors);
  if (errors.length || values.includes(0)) {
    $("message").textContent = errors.length
      ? "Revisa les caselles marcades."
      : "Encara hi ha caselles buides.";
    return;
  }
  solved = true;
  $("check").disabled = true;
  const fresh = level > progress.levels;
  const sage = savisDoku.find((s) => s.target === level);
  if (fresh) progress.levels = level;
  delete progress.drafts[level];
  save();
  $("message").textContent = !fresh
    ? "Molt bé! Nivell ja superat."
    : "Molt bé!" +
      (profile ? " +1 moneda" : "") +
      (sage ? " · 🏆 " + sage.name + "!" : "");
  $("next").hidden = false;
  $("next").textContent = level % 100 ? "Següent nivell →" : "Temples";
  if (fresh) {
    sync();
    if (level % 100 === 0) {
      $("award").textContent = titles[temple] + " completat!";
      $("unlock").textContent =
        temple === 2
          ? "Has superat els 300 nivells dels nou savis!"
          : "Has desbloquejat el " + titles[temple + 1] + "!";
      document.querySelector("dialog").showModal();
    }
  }
};
$("continue").onclick = () => {
  document.querySelector("dialog").close();
  menu();
};
$("next").onclick = () => {
  if (level % 100 === 0) return menu();
  page = Math.floor((level % 100) / 10);
  play(level + 1);
};
async function refresh() {
  $("play").disabled = true;
  await sync();
  $("play").disabled = false;
  if (!$("menu").hidden) menu();
  if (!$("book").hidden) book(page);
}
$("status").onclick = refresh;
window.addEventListener("online", refresh);
refresh();
