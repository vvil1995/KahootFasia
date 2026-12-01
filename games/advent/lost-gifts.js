"use strict";

function fasiaAdventShuffle(values) {
  const shuffled = [...values];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function fasiaAdventCreateQuestions(operation) {
  const subtraction = operation === "subtract";
  const pairs = [];
  if (subtraction) {
    for (let a = 0; a <= 10; a++) {
      for (let b = 0; b <= a; b++) pairs.push([a, b]);
    }
  } else {
    for (let a = 1; a <= 5; a++) {
      for (let b = a; a + b <= 10; b++) pairs.push([a, b]);
    }
  }

  return fasiaAdventShuffle(pairs).slice(0, 10).map(pair => {
    const [a, b] = subtraction ? pair : fasiaAdventShuffle(pair);
    const correct = subtraction ? a - b : a + b;
    const minAnswer = subtraction ? 0 : 1;
    const distractors = Array.from({ length: 11 - minAnswer }, (_, i) => i + minAnswer)
      .filter(value => value !== correct && Math.abs(value - correct) <= 3);
    return {
      expression: `${a} ${subtraction ? "−" : "+"} ${b}`,
      correct,
      choices: fasiaAdventShuffle([correct, ...fasiaAdventShuffle(distractors).slice(0, 2)]),
    };
  });
}
