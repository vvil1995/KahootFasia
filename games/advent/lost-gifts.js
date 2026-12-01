"use strict";

function fasiaAdventShuffle(values) {
  const shuffled = [...values];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function fasiaAdventCreateQuestions() {
  const sums = [];
  for (let a = 1; a <= 5; a++) {
    for (let b = a; a + b <= 10; b++) sums.push([a, b]);
  }
  return fasiaAdventShuffle(sums).slice(0, 10).map(pair => {
    const [a, b] = fasiaAdventShuffle(pair);
    const correct = a + b;
    const distractors = Array.from({ length: 10 }, (_, i) => i + 1)
      .filter(value => value !== correct && Math.abs(value - correct) <= 3);
    return { a, b, correct, choices: fasiaAdventShuffle([correct, ...fasiaAdventShuffle(distractors).slice(0, 2)]) };
  });
}
