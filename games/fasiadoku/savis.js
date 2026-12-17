const savisDoku = [
  [33, "gos", "hulk", "Hulk savi"],
  [66, "lleo", "lleo", "Lleó savi"],
  [100, "panda", "panda", "Panda savi"],
  [133, "pingui", "pingui", "Pingüí savi"],
  [166, "tuca", "tuca", "Tucà savi"],
  [200, "serp", "serp", "Serp sàvia"],
  [233, "os_polar", "os-polar", "Ós polar savi"],
  [266, "ximpanze", "ximpanze", "Ximpanzé savi"],
  [300, "pop", "pop", "Pop savi"],
].map(([target, family, file, name], i) => {
  const temple = [
    "Temple de l’Aprenent",
    "Temple de l’Expert",
    "Temple del Gran Savi",
  ][Math.floor(i / 3)];
  const condition =
    target % 100
      ? `Supera ${target % 100} nivells del ${temple}.`
      : `Completa el ${temple}.`;
  return {
    target,
    family,
    name,
    condition,
    id: "fd_" + target,
    asset: "fasiadoku_" + family,
    image: "assets/avatars/exclusius/fasiadoku/" + file + "-savi.webp",
  };
});
