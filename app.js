"use strict";

const $ = (selector) => document.querySelector(selector);
const screens = {
  welcome: $("#welcome-screen"),
  class: $("#class-screen"),
  grade: $("#grade-screen"),
  topics: $("#topics-screen"),
  quiz: $("#quiz-screen"),
  result: $("#result-screen"),
};
$("#brand-splash").addEventListener("animationend", (event) => {
  if (event.animationName === "splash-exit") event.currentTarget.remove();
});
const defaults = { questionCount: 10, music: true, volume: 40, sounds: true };
const saved = loadSettings();
let settings = { ...defaults, ...saved };
let questions = [];
let questionIndex = 0;
let score = 0;
let answered = false;
let audioContext;
let musicTimer;
let musicGain;
let musicStep = 0;

const topicCatalog = {
  number: { title: "Number operations", detail: "Whole numbers and integers", icon: "＋" },
  fractions: { title: "Fractions & decimals", detail: "Fractions, decimals and percentages", icon: "½" },
  ratio: { title: "Ratio & proportion", detail: "Ratios, rates and sharing", icon: "∶" },
  algebra: { title: "Algebra", detail: "Expressions and equations", icon: "x" },
  geometry: { title: "Geometry", detail: "Angles, shapes and lines", icon: "△" },
  measurement: { title: "Measurement", detail: "Perimeter, area and volume", icon: "↔" },
  statistics: { title: "Statistics", detail: "Data, averages and charts", icon: "▥" },
  probability: { title: "Probability", detail: "Chance and likelihood", icon: "◉" },
  sets: { title: "Sets", detail: "Elements, subsets and Venn diagrams", icon: "∩" },
  indices: { title: "Number & indices", detail: "Number systems, powers and roots", icon: "x²" },
  functions: { title: "Algebra & functions", detail: "Equations, expressions and graphs", icon: "ƒ" },
  sequences: { title: "Sequences & series", detail: "Patterns and arithmetic sequences", icon: "…" },
  coordinate: { title: "Coordinate geometry", detail: "Coordinates, gradients and distance", icon: "⌖" },
  trigonometry: { title: "Geometry & trigonometry", detail: "Angles, shapes and right triangles", icon: "∠" },
  bearings: { title: "Bearings", detail: "Three-figure bearings and direction", icon: "↗" },
  vectors: { title: "Vectors", detail: "Vector notation and operations", icon: "→" },
};

const topicHints = {
  number: "Choose addition or subtraction, then work carefully with the two numbers.",
  fractions: "For a fraction of an amount, divide by the denominator first. For a percentage, use the percentage over 100.",
  ratio: "Add the ratio parts to find the total number of equal shares.",
  algebra: "Use the inverse operation to get x by itself.",
  geometry: "A triangle has 180° in total. Angles on a straight line also add up to 180°.",
  measurement: "Area uses length × width. Perimeter is the distance around the shape.",
  statistics: "To find the mean, add all the values and divide by how many values there are.",
  probability: "Find the fraction of outcomes that are red, then multiply by the number of draws.",
  sets: "For a union, add the two set sizes and subtract the elements counted in both.",
  indices: "An index tells you how many times to multiply the base by itself.",
  functions: "Substitute the given input value everywhere you see x.",
  sequences: "Compare consecutive terms to find the amount being added each time.",
  coordinate: "The midpoint's x-coordinate is the average of the two x-coordinates.",
  trigonometry: "Recall the exact trigonometric ratios for the special angles 30°, 45°, and 60°.",
  bearings: "Bearings are measured clockwise from north and written using three digits. A reverse bearing differs by 180°.",
  vectors: "Add or subtract vectors one coordinate at a time. For a magnitude, use a² + b² = c².",
};

const topicsByGrade = {
  "jhs-1": ["number", "fractions", "ratio", "algebra", "geometry", "measurement", "statistics"],
  "jhs-2": ["bearings", "number", "fractions", "ratio", "algebra", "geometry", "measurement", "probability", "statistics"],
  "jhs-3": ["bearings", "number", "fractions", "ratio", "algebra", "geometry", "measurement", "probability", "statistics"],
  "shs-1": ["vectors", "bearings", "sets", "indices", "algebra", "functions", "geometry", "trigonometry", "statistics", "probability"],
  "shs-2": ["vectors", "bearings", "sets", "indices", "algebra", "functions", "sequences", "coordinate", "trigonometry", "statistics", "probability"],
  "shs-3": ["vectors", "bearings", "sets", "indices", "algebra", "functions", "sequences", "coordinate", "trigonometry", "statistics", "probability"],
};

function loadSettings() {
  try {
    const parsed = JSON.parse(localStorage.getItem("mathsques-settings") || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveSettings() {
  localStorage.setItem("mathsques-settings", JSON.stringify(settings));
}

function showScreen(name) {
  for (const [key, screen] of Object.entries(screens)) {
    screen.hidden = key !== name;
    screen.classList.toggle("active", key === name);
  }
}

function schoolLabel(schoolClass = settings.schoolClass) {
  return schoolClass === "shs" ? "SHS" : "JHS";
}

function gradeLabel(grade = settings.grade) {
  if (!grade) return "";
  const [schoolClass, year] = grade.split("-");
  return `${schoolLabel(schoolClass)} ${year}`;
}

function updateFooter() {
  const pieces = [];
  if (settings.grade) pieces.push(gradeLabel().toUpperCase());
  if (settings.topic) pieces.push(topicCatalog[settings.topic]?.title.toUpperCase());
  $("#footer-level").textContent = pieces.join(" · ") || "CHOOSE A TOPIC";
}

function selectClass(schoolClass) {
  settings.schoolClass = schoolClass;
  settings.grade = "";
  settings.topic = "";
  $("#grade-class-label").textContent = schoolLabel(schoolClass);
  renderGrades(schoolClass);
  updateFooter();
  saveSettings();
  showScreen("grade");
}

function renderGrades(schoolClass) {
  const picker = $("#grade-picker");
  picker.replaceChildren();
  for (const year of [1, 2, 3]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "grade-card";
    const label = document.createElement("span");
    label.className = "grade-card-label";
    label.textContent = `${schoolLabel(schoolClass)} ${year}`;
    const detail = document.createElement("span");
    detail.className = "grade-card-detail";
    detail.textContent = `Year ${year}`;
    const arrow = document.createElement("span");
    arrow.className = "grade-card-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "→";
    button.append(label, detail, arrow);
    button.addEventListener("click", () => selectGrade(`${schoolClass}-${year}`));
    picker.append(button);
  }
}

function selectGrade(grade) {
  settings.grade = grade;
  settings.topic = "";
  $("#topics-grade-label").textContent = gradeLabel(grade);
  renderTopics(grade);
  updateFooter();
  saveSettings();
  showScreen("topics");
}

function renderTopics(grade) {
  const grid = $("#topic-grid");
  grid.replaceChildren();
  for (const key of topicsByGrade[grade]) {
    const topic = topicCatalog[key];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "topic-card";
    const icon = document.createElement("span");
    icon.className = "topic-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = topic.icon;
    const title = document.createElement("span");
    title.className = "topic-title";
    title.textContent = topic.title;
    const detail = document.createElement("span");
    detail.className = "topic-detail";
    detail.textContent = topic.detail;
    const top = document.createElement("span");
    top.className = "topic-card-top";
    const access = document.createElement("span");
    access.className = "topic-access-tag";
    access.textContent = "FREE";
    top.append(icon, access);
    const arrow = document.createElement("span");
    arrow.className = "topic-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "→";
    button.append(top, title, detail, arrow);
    button.addEventListener("click", () => startGame(key));
    grid.append(button);
  }
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function question(text, answer, explanation) {
  return { text, answer, explanation, hint: topicHints[settings.topic] };
}

function makeQuestion(topicKey) {
  const year = Number(settings.grade?.split("-")[1] || 1);
  const shs = settings.schoolClass === "shs";
  const scale = shs ? year + 2 : year;
  let a;
  let b;
  let c;

  switch (topicKey) {
    case "number": {
      a = randomInt(10 * scale, 40 * scale);
      b = randomInt(2 * scale, 15 * scale);
      if (Math.random() < 0.5) return question(`${a} + ${b} = ?`, a + b, `Add the two numbers: ${a} + ${b} = ${a + b}.`);
      if (b > a) [a, b] = [b, a];
      return question(`${a} − ${b} = ?`, a - b, `Subtract ${b} from ${a}: ${a} − ${b} = ${a - b}.`);
    }
    case "fractions": {
      if (Math.random() < 0.5) {
        const denominator = randomInt(4, 12);
        const numerator = randomInt(1, denominator - 1);
        const multiplier = randomInt(2, 5);
        return question(
          `What is ${numerator}/${denominator} of ${denominator * multiplier}?`,
          numerator * multiplier,
          `Divide ${denominator * multiplier} by ${denominator} to find 1/${denominator}: ${multiplier}. Then multiply by ${numerator}: ${multiplier} × ${numerator} = ${numerator * multiplier}.`
        );
      }
      const percent = randomInt(1, 9) * 10;
      const base = randomInt(2, 20) * 10;
      return question(`${percent}% of ${base} = ?`, percent * base / 100, `${percent}% means ${percent}/100. Calculate ${base} × ${percent}/100 = ${percent * base / 100}.`);
    }
    case "ratio": {
      a = randomInt(1, 5);
      b = randomInt(2, 6);
      c = randomInt(4, 12);
      return question(
        `Share ${c * (a + b)} in the ratio ${a}:${b}. What is the larger share?`,
        c * Math.max(a, b),
        `There are ${a + b} ratio parts, so each part is ${c * (a + b)} ÷ ${a + b} = ${c}. The larger ratio part is ${Math.max(a, b)}, so its share is ${Math.max(a, b)} × ${c} = ${c * Math.max(a, b)}.`
      );
    }
    case "algebra": {
      a = randomInt(2, 12 + scale);
      b = randomInt(2, 15 * scale);
      c = a * b;
      return question(`Solve for x: ${a}x = ${c}`, b, `Divide both sides by ${a}: x = ${c} ÷ ${a} = ${b}.`);
    }
    case "geometry": {
      if (Math.random() < 0.5) {
        a = randomInt(30, 120);
        b = randomInt(20, 150 - a);
        return question(
          `Two angles in a triangle are ${a}° and ${b}°. What is the third angle?`,
          180 - a - b,
          `Angles in a triangle add to 180°. Subtract the known angles: 180° − ${a}° − ${b}° = ${180 - a - b}°.`
        );
      }
      a = randomInt(30, 160);
      return question(`An angle on a straight line is ${a}°. What is the other angle?`, 180 - a, `Angles on a straight line add to 180°. So 180° − ${a}° = ${180 - a}°.`);
    }
    case "measurement": {
      a = randomInt(3, 20);
      b = randomInt(3, 15);
      if (Math.random() < 0.5) return question(`Find the area of a rectangle ${a} cm by ${b} cm.`, a * b, `Area = length × width, so ${a} × ${b} = ${a * b} cm².`);
      return question(`Find the perimeter of a rectangle ${a} cm by ${b} cm.`, 2 * (a + b), `Perimeter = 2 × (length + width), so 2 × (${a} + ${b}) = ${2 * (a + b)} cm.`);
    }
    case "statistics": {
      a = randomInt(2, 12);
      b = randomInt(3, 15);
      c = randomInt(1, 10);
      const d = randomInt(2, 12);
      return question(
        `Find the mean of ${a}, ${b}, ${c}, and ${d}.`,
        (a + b + c + d) / 4,
        `Add the values and divide by how many there are: (${a} + ${b} + ${c} + ${d}) ÷ 4 = ${(a + b + c + d) / 4}.`
      );
    }
    case "probability": {
      a = randomInt(2, 6);
      b = randomInt(2, 8);
      c = randomInt(2, 10);
      return question(
        `A bag has ${a} red and ${b} blue counters. How many red counters are expected in ${c * (a + b)} draws with replacement?`,
        c * a,
        `The chance of red is ${a}/${a + b}. Multiply by the number of draws: ${c * (a + b)} × ${a}/${a + b} = ${c * a} red counters.`
      );
    }
    case "sets": {
      a = randomInt(12, 35);
      b = randomInt(10, 30);
      c = randomInt(3, Math.min(a, b, 10));
      return question(
        `Set A has ${a} elements and set B has ${b}. If ${c} are in both, how many are in A ∪ B?`,
        a + b - c,
        `Add both set sizes, then subtract the ${c} shared elements once so they are not counted twice: ${a} + ${b} − ${c} = ${a + b - c}.`
      );
    }
    case "indices": {
      a = randomInt(2, shs ? 5 : 4);
      b = randomInt(2, shs ? 4 : 3);
      return question(`Evaluate ${a}^${b}.`, a ** b, `${a}^${b} means multiply ${a} by itself ${b} times: ${Array(b).fill(a).join(" × ")} = ${a ** b}.`);
    }
    case "functions": {
      a = randomInt(2, 6 + year);
      b = randomInt(1, 10);
      c = randomInt(1, 8);
      return question(`If f(x) = ${a}x + ${b}, what is f(${c})?`, a * c + b, `Substitute ${c} for x: f(${c}) = ${a} × ${c} + ${b} = ${a * c} + ${b} = ${a * c + b}.`);
    }
    case "sequences": {
      a = randomInt(2, 10);
      b = randomInt(2, 8);
      return question(
        `What is the next term? ${a}, ${a + b}, ${a + 2 * b}, …`,
        a + 3 * b,
        `The sequence increases by ${b} each time. Add ${b} to the last term: ${a + 2 * b} + ${b} = ${a + 3 * b}.`
      );
    }
    case "coordinate": {
      a = randomInt(-8, 8);
      b = randomInt(-8, 8);
      c = randomInt(2, 10);
      return question(
        `What is the x-coordinate of the midpoint of (${a}, ${b}) and (${a + 2 * c}, ${b + 4})?`,
        a + c,
        `Average the x-coordinates: (${a} + ${a + 2 * c}) ÷ 2 = ${a + c}.`
      );
    }
    case "trigonometry": {
      const values = [
        { text: "What is sin 30°?", answer: 0.5, explanation: "From the special-angle ratios, sin 30° = 1/2." },
        { text: "What is cos 60°?", answer: 0.5, explanation: "From the special-angle ratios, cos 60° = 1/2." },
        { text: "What is tan 45°?", answer: 1, explanation: "tan θ = opposite ÷ adjacent. At 45°, those sides are equal, so tan 45° = 1." },
        { text: "What is sin 90°?", answer: 1, explanation: "From the special-angle ratios, sin 90° = 1." },
      ];
      return { ...values[randomInt(0, values.length - 1)], hint: topicHints.trigonometry };
    }
    case "bearings": {
      const bearing = randomInt(0, 359);
      if (Math.random() < 0.5) {
        const reverse = (bearing + 180) % 360;
        return question(
          `The bearing of B from A is ${String(bearing).padStart(3, "0")}°. What is the bearing of A from B?`,
          reverse,
          `A reverse bearing is 180° in the opposite direction. ${bearing < 180 ? `${bearing}° + 180°` : `${bearing}° − 180°`} = ${reverse}°.`
        );
      }
      const turn = randomInt(20, 150);
      const turned = (bearing + turn) % 360;
      return question(
        `A ship is heading ${String(bearing).padStart(3, "0")}° and turns ${turn}° clockwise. What is its new bearing?`,
        turned,
        `Add the clockwise turn to the current bearing: ${bearing}° + ${turn}° = ${bearing + turn}°. Bearings go from 000° to 359°, so the new bearing is ${turned}°.`
      );
    }
    case "vectors": {
      if (Math.random() < 0.7) {
        a = randomInt(-9, 9);
        b = randomInt(-9, 9);
        c = randomInt(-9, 9);
        const d = randomInt(-9, 9);
        const add = Math.random() < 0.5;
        const sign = add ? "+" : "−";
        const second = add ? b + d : b - d;
        return question(
          `If u = (${a}, ${b}) and v = (${c}, ${d}), what is the second component of u ${sign} v?`,
          second,
          `Work with the second components only: ${b} ${sign} (${d}) = ${second}.`
        );
      }
      const triples = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10]];
      const [x, y, magnitude] = triples[randomInt(0, triples.length - 1)];
      return question(
        `What is the magnitude of the vector (${x}, ${y})?`,
        magnitude,
        `Use the magnitude formula √(x² + y²): √(${x}² + ${y}²) = √(${x * x} + ${y * y}) = ${magnitude}.`
      );
    }
    default:
      return question("What is 12 + 8?", 20, "Add the two numbers: 12 + 8 = 20.");
  }
}

function buildQuestions(topicKey) {
  const count = Number(settings.questionCount);
  const next = [];
  for (let i = 0; i < count; i += 1) next.push(makeQuestion(topicKey));
  return next;
}

function makeChoices(answer) {
  const choices = new Set([answer]);
  while (choices.size < 4) {
    const offset = randomInt(1, Math.max(5, Math.ceil(Math.abs(answer) * 0.2)));
    choices.add(answer + (Math.random() < 0.5 ? offset : -offset));
  }
  return [...choices].sort(() => Math.random() - 0.5);
}

function startGame(topicKey) {
  settings.topic = topicKey;
  saveSettings();
  updateFooter();
  questions = buildQuestions(topicKey);
  questionIndex = 0;
  score = 0;
  showScreen("quiz");
  renderQuestion();
  if (settings.music) startMusic();
}

function renderQuestion() {
  answered = false;
  const current = questions[questionIndex];
  const total = questions.length;
  $("#round-label").textContent = `QUESTION ${questionIndex + 1} OF ${total}`;
  $("#current-score").textContent = String(score);
  $("#question-hint").textContent = `${gradeLabel()} · ${topicCatalog[settings.topic].title}`;
  $("#question-text").textContent = current.text;
  $("#progress-fill").dataset.step = String(Math.ceil(((questionIndex + 1) / total) * 20));
  $("#feedback").textContent = "";
  $("#feedback").className = "feedback";
  $("#explanation-label").textContent = "Hint";
  $("#explanation-text").textContent = current.hint || topicHints[settings.topic] || "Work through the question one step at a time.";
  $("#next-question").hidden = true;
  const grid = $("#answers-grid");
  grid.replaceChildren();
  makeChoices(current.answer).forEach((choice) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-button";
    button.textContent = String(choice);
    button.addEventListener("click", () => chooseAnswer(button, choice));
    grid.append(button);
  });
}

function chooseAnswer(button, choice) {
  if (answered) return;
  answered = true;
  const correct = choice === questions[questionIndex].answer;
  if (correct) score += 1;
  document.querySelectorAll(".answer-button").forEach((answerButton) => {
    answerButton.disabled = true;
    if (Number(answerButton.textContent) === questions[questionIndex].answer) {
      answerButton.classList.add("correct");
    }
  });
  if (!correct) button.classList.add("incorrect");
  if (!correct && "vibrate" in navigator) navigator.vibrate([400, 120, 400, 120, 400]);
  const feedback = $("#feedback");
  feedback.textContent = correct ? "That’s right — nice work!" : `Not quite. The answer is ${questions[questionIndex].answer}.`;
  feedback.classList.add(correct ? "is-correct" : "is-incorrect");
  $("#explanation-label").textContent = "How to solve it";
  $("#explanation-text").textContent = questions[questionIndex].explanation;
  $("#current-score").textContent = String(score);
  if (settings.sounds) playAnswerSound(correct);
  $("#next-question").hidden = false;
  $("#next-question-label").textContent = questionIndex === questions.length - 1
    ? "See your results"
    : "Next question";
}

function nextQuestion() {
  questionIndex += 1;
  if (questionIndex >= questions.length) finishGame();
  else renderQuestion();
}

function finishGame() {
  stopMusic();
  const percent = Math.round((score / questions.length) * 100);
  const best = Math.max(score, Number(localStorage.getItem("mathsques-best") || 0));
  localStorage.setItem("mathsques-best", String(best));
  $("#best-score").textContent = String(best);
  $("#result-score").textContent = `${score}/${questions.length}`;
  $("#result-percent").textContent = `${percent}%`;
  $("#result-copy").textContent = `You got ${score} out of ${questions.length} questions right in ${topicCatalog[settings.topic].title}.`;
  $("#result-title").textContent = percent === 100 ? "Perfect score!" : percent >= 70 ? "Brilliant work!" : percent >= 40 ? "Nice effort!" : "Keep practising!";
  $("#result-icon").textContent = percent === 100 ? "🏆" : percent >= 70 ? "✨" : "💪";
  showScreen("result");
}

function getAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  audioContext ||= new AudioContextClass();
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function playTone(frequency, startTime, duration, volume, waveform = "sine", destination) {
  const context = getAudioContext();
  if (!context) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(frequency, startTime);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), startTime + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(gain);
  gain.connect(destination || context.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.03);
}

function startMusic() {
  const context = getAudioContext();
  if (!context || musicTimer) return;
  musicGain = context.createGain();
  musicGain.gain.value = Number(settings.volume) / 100 * 0.38;
  musicGain.connect(context.destination);
  const melody = [523.25, 392, 440, 392, 349.23, 392, 329.63, 392, 523.25, 440, 392, 349.23, 440, 392, 349.23, 329.63];
  const chords = [
    [130.81, 164.81, 196],
    [110, 130.81, 164.81],
    [87.31, 130.81, 174.61],
    [98, 146.83, 196],
  ];
  const playNote = () => {
    const now = context.currentTime;
    const note = melody[musicStep % melody.length];
    playTone(note, now, 0.52, 0.22, "sine", musicGain);
    if (musicStep % 4 === 0) {
      const chord = chords[Math.floor(musicStep / 4) % chords.length];
      chord.forEach((frequency, index) => {
        playTone(frequency, now, 1.85, index === 0 ? 0.15 : 0.065, "triangle", musicGain);
      });
    }
    musicStep += 1;
  };
  playNote();
  musicTimer = window.setInterval(playNote, 480);
}

function stopMusic() {
  if (musicTimer) window.clearInterval(musicTimer);
  musicTimer = undefined;
  if (musicGain && audioContext) {
    const oldGain = musicGain;
    musicGain = undefined;
    oldGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.12);
    window.setTimeout(() => oldGain.disconnect(), 600);
  }
}

function playAnswerSound(correct) {
  const context = getAudioContext();
  if (!context) return;
  playTone(correct ? 660 : 220, context.currentTime, 0.18, 0.12, "triangle");
  if (correct) playTone(880, context.currentTime + 0.09, 0.24, 0.1, "triangle");
}

function syncSettingsControls() {
  $("#question-count").value = ["5", "10", "15", "20"].includes(String(settings.questionCount))
    ? String(settings.questionCount)
    : "10";
  $("#music-toggle").checked = Boolean(settings.music);
  $("#music-volume").value = String(Math.min(100, Math.max(0, Number(settings.volume) || 0)));
  $("#sound-toggle").checked = Boolean(settings.sounds);
  $("#volume-setting").hidden = !settings.music;
}

$("#start-game").addEventListener("click", () => showScreen("class"));
$("#class-screen").addEventListener("click", (event) => {
  const button = event.target.closest("[data-class]");
  if (button) selectClass(button.dataset.class);
});
$("#next-question").addEventListener("click", nextQuestion);
$("#play-again").addEventListener("click", () => startGame(settings.topic));
$("#change-level").addEventListener("click", () => showScreen("topics"));
$("#settings-open").addEventListener("click", () => $("#settings-dialog").showModal());
document.querySelectorAll("[data-back]").forEach((button) => {
  button.addEventListener("click", () => showScreen(button.dataset.back));
});
$("#music-toggle").addEventListener("change", (event) => {
  settings.music = event.target.checked;
  $("#volume-setting").hidden = !settings.music;
  saveSettings();
  if (!settings.music) stopMusic();
  else if (!screens.quiz.hidden) startMusic();
});
$("#music-volume").addEventListener("input", (event) => {
  settings.volume = Number(event.target.value);
  if (musicGain && audioContext) musicGain.gain.setTargetAtTime(settings.volume / 100 * 0.38, audioContext.currentTime, 0.08);
  saveSettings();
});
$("#sound-toggle").addEventListener("change", (event) => {
  settings.sounds = event.target.checked;
  saveSettings();
});
$("#question-count").addEventListener("change", (event) => {
  settings.questionCount = Number(event.target.value);
  saveSettings();
});
$("#settings-dialog").addEventListener("click", (event) => {
  if (event.target === $("#settings-dialog")) $("#settings-dialog").close();
});

updateFooter();
syncSettingsControls();
$("#best-score").textContent = localStorage.getItem("mathsques-best") || "0";
