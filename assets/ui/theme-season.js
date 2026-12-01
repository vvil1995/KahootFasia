"use strict";

(() => {
  // Start dates are inclusive. End dates are exclusive, in Madrid local time.
  const seasons = [
    { theme: "christmas", from: 20261201, until: 20270107 },
  ];
  const madrid = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
  });
  const parts = Object.fromEntries(madrid.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  const today = Number(parts.year + parts.month + parts.day);
  document.documentElement.dataset.fvTheme =
    seasons.find(({ from, until }) => from <= today && today < until)?.theme ?? "original";
})();
