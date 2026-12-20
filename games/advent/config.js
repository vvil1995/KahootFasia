"use strict";

const fasiaAdventDays = [
  { day: 1, position: [28, 26, 22, 17], game: "lostGifts",
    reward: { id: "hulk_pare_noel", name: "Hulk Pare Noel", character: "gos", image: "assets/avatars/exclusius/hulk_pare_noel.webp" } },
  { day: 2, position: [69, 61, 28, 17], game: "lostGifts", operation: "subtract",
    reward: { id: "marc_nadal_llums", name: "Marc de llums de Nadal", image: "assets/marcs/marc_nadal_llums.webp" } },
  { day: 3, position: [40, 80, 31, 17], game: "catchOrnaments",
    reward: { id: "gat_elf", name: "Gat elf", character: "gat", image: "assets/avatars/exclusius/gat_elf.webp" } },
  { day: 4, position: [73, 80, 24, 17], game: "decorateTree",
    reward: { id: "lleo_trencanous", name: "Lleó trencanous", character: "lleo", image: "assets/avatars/exclusius/lleo_trencanous.webp" } },
  { day: 9, position: [3, 24, 23, 19], game: "lightTree",
    reward: { id: "golden_arbre_nadal", name: "Golden Arbre de Nadal", character: "golden", image: "assets/avatars/exclusius/golden_arbre_nadal.webp" } },
  { day: 10, position: [3, 81, 35, 16], game: "snowBattle",
    reward: { id: "os_polar_guerrer_gel", name: "Os Polar Guerrer de Gel", character: "os_polar", image: "assets/avatars/exclusius/os_polar_guerrer_gel.webp" } },
  { day: 11, position: [78, 25, 19, 18], game: "delivery",
    reward: { id: "capibara_ren", name: "Capibara Ren", character: "capibara", image: "assets/avatars/exclusius/capibara_ren.webp" } },
  { day: 14, position: [3, 62, 20, 17], game: "hiddenStar",
    reward: { id: "panda_elf_nadal", name: "Panda Elf de Nadal", character: "panda", image: "assets/avatars/exclusius/panda_elf_nadal.webp" } },
  { day: 15, position: [25, 63, 42, 15], game: "grinchMaze",
    reward: { id: "os_polar_grinch", name: "Os Polar Grinch", character: "os_polar", image: "assets/avatars/exclusius/os_polar_grinch.webp" } },
  { day: 16, position: [76, 45, 21, 14], game: "snowRoll",
    reward: { id: "pingui_ninot_neu", name: "Pingüí Ninot de Neu", character: "pingui", image: "assets/avatars/exclusius/pingui_ninot_neu.webp" } },
  { day: 17, position: [3, 45, 32, 15], game: "talentShow", progressKey: "advent2026TalentShow", reward: { id: "border_collie_nadal", name: "Border Collie Nadal", character: "border_collie", existingCatalogSkin: true, image: "assets/avatars/avatars-2/border_collie_nadal.webp" } },
  { day: 18, position: [37, 45, 37, 15], game: "talentShow", progressKey: "advent2026Precision", reward: { id: "bulldog_caganer", name: "Bulldog Francès Caganer", character: "bulldog", existingCatalogSkin: true, image: "assets/avatars/bulldog_caganer.webp" } },
  { day: 21, position: [52, 24, 24, 19], game: "christmasQuest", progressKey: "advent2026ChristmasQuest", reward: { id: "colom_pare_noel", name: "Colom Pare Noel", character: "colom", existingCatalogSkin: true, image: "assets/avatars/colom_pare_noel.webp" } },
];

const fasiaAdventDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
});

function fasiaAdventDateNumber(now) {
  const parts = Object.fromEntries(fasiaAdventDate.formatToParts(now).map(({ type, value }) => [type, value]));
  return Number(parts.year + parts.month + parts.day);
}

function fasiaAdventIsOpen(day, now = new Date()) {
  return fasiaAdventDateNumber(now) >= 20261200 + day;
}

function fasiaAdventIsDecember(now = new Date()) {
  return Math.floor(fasiaAdventDateNumber(now) / 100) === 202612;
}
