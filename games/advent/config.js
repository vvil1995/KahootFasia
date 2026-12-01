"use strict";

const fasiaAdventDays = [
  { day: 1, position: [3, 5, 11, 12], game: "lostGifts",
    reward: { id: "hulk_pare_noel", name: "Hulk Pare Noel", character: "gos", image: "assets/avatars/exclusius/hulk_pare_noel.webp" } },
  { day: 2, position: [72, 1, 10, 15],
    reward: { id: "marc_nadal_llums", name: "Marc de llums de Nadal", image: "assets/marcs/marc_nadal_llums.webp" } },
  { day: 3, position: [24, 84, 11, 13],
    reward: { id: "gat_elf", name: "Gat elf", character: "gat", image: "assets/avatars/exclusius/gat_elf.webp" } },
  { day: 4, position: [86, 89, 13, 10],
    reward: { id: "lleo_trencanous", name: "Lleó trencanous", character: "lleo", image: "assets/avatars/exclusius/lleo_trencanous.webp" } },
  { day: 9, position: [16, 2, 10, 13] },
  { day: 10, position: [40, 84, 9, 15] },
  { day: 11, position: [90, 4, 9, 12] },
  { day: 14, position: [2, 85, 11, 13] },
  { day: 15, position: [71, 86, 12, 12] },
  { day: 16, position: [83, 25, 10, 11] },
  { day: 17, position: [54, 91, 13, 9] },
  { day: 18, position: [59, 49, 9, 12] },
  { day: 21, position: [25, 44, 9, 14] },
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
