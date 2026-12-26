"use strict";

const $ = (selector) => document.querySelector(selector);
const screens = {
  welcome: $("#welcome-screen"),
  quiz: $("#quiz-screen"),
  result: $("#result-screen"),
};
const defaults = { level: "medium", questionCount: 10, music: true, volume: 25, sounds: true };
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

function selectLevel(level) {
  settings.level = level;
  document.querySelectorAll(".level-card").forEach((button) => {
    const selected = button.dataset.level === level;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  $("#footer-level").textContent = `${level.toUpperCase()} MODE`;
  saveSettings();
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeQuestion(level) {
  let a;
  let b;
  let answer;
  let symbol;
  if (level === "easy") {
    a = randomInt(1, 20);
    b = randomInt(1, 20);
    if (Math.random() < 0.3) {
      if (b > a) [a, b] = [b, a];
      symbol = "−";
      answer = a - b;
    } else {
      symbol = "+";
      answer = a + b;
    }
  } else if (level === "medium") {
    const operation = randomInt(0, 3);
    if (operation === 0) {
      a = randomInt(10, 99); b = randomInt(10, 99); symbol = "+"; answer = a + b;
    } else if (operation === 1) {
      a = randomInt(25, 150); b = randomInt(5, a); symbol = "−"; answer = a - b;
    } else if (operation === 2) {
      a = randomInt(2, 12); b = randomInt(2, 12); symbol = "×"; answer = a * b;
    } else {
      b = randomInt(2, 12); answer = randomInt(2, 12); a = b * answer; symbol = "÷";
    }
  } else {
    const operation = randomInt(0, 3);
    if (operation === 0) {
      a = randomInt(12, 30); b = randomInt(12, 30); const c = randomInt(2, 20);
      symbol = ""; answer = a + b * c;
      return { text: `${a} + ${b} × ${c} = ?`, answer };
    } else if (operation === 1) {
      a = randomInt(12, 30); b = randomInt(2, 15); symbol = "×"; answer = a * b;
    } else if (operation === 2) {
      b = randomInt(3, 15); answer = randomInt(10, 25); a = b * answer; symbol = "÷";
    } else {
      a = randomInt(150, 500); b = randomInt(25, a - 1); symbol = "−"; answer = a - b;
    }
  }
  return { text: `${a} ${symbol} ${b} = ?`, answer };
}

function buildQuestions() {
  const count = Number(settings.questionCount);
  const next = [];
  for (let i = 0; i < count; i += 1) {
    let question;
    let attempts = 0;
    do {
      question = makeQuestion(settings.level);
      attempts += 1;
    } while (next.some((item) => item.text === question.text) && attempts < 20);
    next.push(question);
  }
  return next;
}

function makeChoices(answer) {
  const choices = new Set([answer]);
  while (choices.size < 4) {
    const offset = randomInt(1, Math.max(5, Math.ceil(Math.abs(answer) * 0.2)));
    const candidate = answer + (Math.random() < 0.5 ? offset : -offset);
    choices.add(candidate);
  }
  return [...choices].sort(() => Math.random() - 0.5);
}

function renderQuestion() {
  answered = false;
  const question = questions[questionIndex];
  const total = questions.length;
  $("#round-label").textContent = `QUESTION ${questionIndex + 1} OF ${total}`;
  $("#current-score").textContent = String(score);
  $("#question-text").textContent = question.text;
  $("#progress-fill").style.width = `${((questionIndex + 1) / total) * 100}%`;
  $("#feedback").textContent = "";
  $("#feedback").className = "feedback";
  $("#next-question").hidden = true;
  const grid = $("#answers-grid");
  grid.replaceChildren();
  makeChoices(question.answer).forEach((choice) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-button";
    button.textContent = String(choice);
    button.addEventListener("click", () => chooseAnswer(button, choice));
    grid.append(button);
  });
}

function startGame() {
  questions = buildQuestions();
  questionIndex = 0;
  score = 0;
  showScreen("quiz");
  renderQuestion();
  if (settings.music) startMusic();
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
  const feedback = $("#feedback");
  feedback.textContent = correct ? "That’s right — nice work!" : `Not quite. The answer is ${questions[questionIndex].answer}.`;
  feedback.classList.add(correct ? "is-correct" : "is-incorrect");
  $("#current-score").textContent = String(score);
  if (settings.sounds) playAnswerSound(correct);
  $("#next-question").hidden = false;
  $("#next-question").innerHTML = questionIndex === questions.length - 1
    ? 'See your results <span aria-hidden="true">→</span>'
    : 'Next question <span aria-hidden="true">→</span>';
}

function nextQuestion() {
  questionIndex += 1;
  if (questionIndex >= questions.length) {
    finishGame();
  } else {
    renderQuestion();
  }
}

function finishGame() {
  stopMusic();
  const percent = Math.round((score / questions.length) * 100);
  const best = Math.max(score, Number(localStorage.getItem("mathsques-best") || 0));
  localStorage.setItem("mathsques-best", String(best));
  $("#best-score").textContent = String(best);
  $("#result-score").textContent = `${score}/${questions.length}`;
  $("#result-percent").textContent = `${percent}%`;
  $("#result-copy").textContent = `You got ${score} out of ${questions.length} questions right.`;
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

function playTone(frequency, startTime, duration, volume, waveform = "sine") {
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
  gain.connect(musicGain || context.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.03);
}

function startMusic() {
  const context = getAudioContext();
  if (!context || musicTimer) return;
  musicGain = context.createGain();
  musicGain.gain.value = Number(settings.volume) / 100 * 0.16;
  musicGain.connect(context.destination);
  const melody = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 392, 349.23];
  const playNote = () => {
    const now = context.currentTime;
    const note = melody[musicStep % melody.length];
    playTone(note, now, 0.72, 0.17);
    if (musicStep % 4 === 0) playTone(note / 2, now, 1.35, 0.12);
    musicStep += 1;
  };
  playNote();
  musicTimer = window.setInterval(playNote, 760);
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
  $("#question-count").value = String(settings.questionCount);
  $("#music-toggle").checked = Boolean(settings.music);
  $("#music-volume").value = String(settings.volume);
  $("#sound-toggle").checked = Boolean(settings.sounds);
  $("#volume-setting").hidden = !settings.music;
}

document.querySelectorAll(".level-card").forEach((button) => {
  button.addEventListener("click", () => selectLevel(button.dataset.level));
});
$("#start-game").addEventListener("click", startGame);
$("#play-again").addEventListener("click", startGame);
$("#next-question").addEventListener("click", nextQuestion);
$("#change-level").addEventListener("click", () => showScreen("welcome"));
$("#settings-open").addEventListener("click", () => $("#settings-dialog").showModal());
$("#music-toggle").addEventListener("change", (event) => {
  settings.music = event.target.checked;
  $("#volume-setting").hidden = !settings.music;
  saveSettings();
  if (!settings.music) stopMusic();
  else if (!screens.quiz.hidden) startMusic();
});
$("#music-volume").addEventListener("input", (event) => {
  settings.volume = Number(event.target.value);
  if (musicGain && audioContext) musicGain.gain.setTargetAtTime(settings.volume / 100 * 0.16, audioContext.currentTime, 0.08);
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

selectLevel(settings.level);
syncSettingsControls();
$("#best-score").textContent = localStorage.getItem("mathsques-best") || "0";
