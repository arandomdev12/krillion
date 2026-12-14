(() => {
  "use strict";

  const puzzle = {
    prompt: "Name something you might find in the ocean.",
    answers: [
      { accepted: ["coelacanth", "coelacanth fish"], display: "Coelacanth", note: "A living fossil, hidden in the deep." },
      { accepted: ["shipwreck", "wreck"], display: "Shipwreck", note: "Lost history beneath the waves." },
      { accepted: ["jellyfish", "jelly fish"], display: "Jellyfish", note: "Beautiful, drifting, and a little mysterious." },
      { accepted: ["octopus"], display: "Octopus", note: "An eight-armed master of disguise." },
      { accepted: ["coral", "coral reef"], display: "Coral", note: "A whole ecosystem in technicolor." },
      { accepted: ["seashell", "shell", "sea shell"], display: "Seashell", note: "A little souvenir from the shore." },
      { accepted: ["fish"], display: "Fish", note: "Classic. There are a lot of them." }
    ]
  };
  const storageKey = "krillion-daily-v1";
  const normalized = (text) => text.trim().toLocaleLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ");
  const dateId = new Date().toISOString().slice(0, 10);
  const date = new Date(`${dateId}T12:00:00Z`);
  const puzzleNumber = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - Date.UTC(2026, 0, 1)) / 86400000) + 1;
  const dateDisplay = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date);
  const dateNode = document.querySelector("#puzzle-date");
  const numberNode = document.querySelector("#puzzle-number");
  const countNode = document.querySelector("#found-count");
  const feedback = document.querySelector("#feedback");
  const input = document.querySelector("#guess-input");
  const form = document.querySelector("#guess-form");
  const giveUp = document.querySelector("#give-up");
  const modal = document.querySelector("#modal");
  const modalContent = document.querySelector("#modal-content");
  const modalTitle = document.querySelector("#modal-title");
  const modalKicker = document.querySelector("#modal-kicker");
  let state = loadState();

  dateNode.textContent = dateDisplay.toUpperCase();
  numberNode.textContent = String(Math.max(1, puzzleNumber)).padStart(3, "0");
  document.querySelector("#prompt-title").textContent = puzzle.prompt;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (saved && saved.date === dateId && Array.isArray(saved.found)) {
        return { date: dateId, found: saved.found.filter((index) => Number.isInteger(index) && index >= 0 && index < puzzle.answers.length), finished: Boolean(saved.finished) };
      }
    } catch (error) {
      console.warn("Could not restore today's game state.", error);
    }
    return { date: dateId, found: [], finished: false };
  }

  function saveState() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch (error) {
      console.warn("Could not save today's game state.", error);
    }
  }

  function setFeedback(message, kind = "") {
    feedback.textContent = message;
    feedback.className = `feedback${kind ? ` ${kind}` : ""}`;
  }

  function render() {
    countNode.textContent = String(state.found.length);
    puzzle.answers.forEach((answer, index) => {
      const row = document.querySelector(`[data-tier="${index + 1}"]`);
      const isFound = state.found.includes(index);
      row.classList.toggle("revealed", isFound);
      document.querySelector(`#answer-${index + 1}`).textContent = isFound || state.finished ? answer.display : "???";
      row.querySelector(".tier-status").textContent = isFound ? "✓" : state.finished ? "·" : "○";
      row.setAttribute("aria-label", `${answer.display}, ${isFound ? "found" : state.finished ? "missed" : "not found"}`);
    });
    input.disabled = state.finished;
    form.querySelector("button").disabled = state.finished;
    giveUp.disabled = state.finished;
    if (state.finished) {
      giveUp.innerHTML = "Dive complete <span aria-hidden=\"true\">✓</span>";
      input.placeholder = "Come back tomorrow for a new dive";
      setFeedback(`${state.found.length} of 7 found. A new dive awaits tomorrow.`);
    }
  }

  function submitGuess(event) {
    event.preventDefault();
    if (state.finished) return;
    const guess = normalized(input.value);
    if (!guess) return;

    const answerIndex = puzzle.answers.findIndex((answer, index) => !state.found.includes(index) && answer.accepted.some((item) => normalized(item) === guess));
    if (answerIndex < 0) {
      const alreadyFound = puzzle.answers.some((answer, index) => state.found.includes(index) && answer.accepted.some((item) => normalized(item) === guess));
      setFeedback(alreadyFound ? "You already found that one. Try another answer!" : "Not quite. Think of something else in the ocean.", "error");
      input.select();
      return;
    }

    state.found.push(answerIndex);
    state.found.sort((a, b) => a - b);
    if (state.found.length === puzzle.answers.length) state.finished = true;
    saveState();
    render();
    if (state.finished) {
      setFeedback("All seven found! You've reached the ocean floor.", "success");
      celebrate();
    } else {
      setFeedback(puzzle.answers[answerIndex].note, "success");
    }
    input.value = "";
    if (!state.finished) input.focus();
  }

  function finishEarly() {
    if (state.finished) return;
    const missing = puzzle.answers.length - state.found.length;
    if (missing > 0 && !window.confirm(`Surface now? ${missing} ${missing === 1 ? "answer" : "answers"} will stay hidden.`)) return;
    state.finished = true;
    saveState();
    render();
    showResults();
  }

  function showResults() {
    modalTitle.textContent = "Dive complete";
    modalKicker.textContent = "YOUR DAILY DIVE";
    modalContent.innerHTML = `<p>You uncovered <strong>${state.found.length} of 7</strong> answers today.</p><div class="stats-grid"><div><strong>${state.found.length}</strong><span>FOUND</span></div><div><strong>${state.found.length === 7 ? "A+" : `${Math.round(state.found.length / 7 * 100)}%`}</strong><span>DIVE SCORE</span></div><div><strong>1</strong><span>DAY STREAK</span></div></div><p>Come back tomorrow for a brand new question.</p>`;
    openModal();
  }

  function showHelp() {
    modalTitle.textContent = "How to play";
    modalKicker.textContent = "THE LOWDOWN";
    modalContent.innerHTML = "<p>Each day brings one question and <strong>seven answers</strong>, ranked from the most unexpected to the most obvious.</p><p>Type an answer and hit enter. A match reveals its spot in the dive. Can you uncover the one-in-a-krillion answer?</p><p>Your progress stays on this device. A fresh puzzle arrives each day.</p>";
    openModal();
  }

  function showStats() {
    modalTitle.textContent = "Your stats";
    modalKicker.textContent = "KEEP DIVING";
    const completed = state.finished ? 1 : 0;
    modalContent.innerHTML = `<div class="stats-grid"><div><strong>${completed}</strong><span>PUZZLES PLAYED</span></div><div><strong>${state.found.length}</strong><span>ANSWERS FOUND</span></div><div><strong>${state.finished && state.found.length === 7 ? 1 : 0}</strong><span>PERFECT DIVES</span></div></div><p>Your stats live here on this device.</p>`;
    openModal();
  }

  function openModal() {
    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  }

  function closeModal() {
    if (typeof modal.close === "function") modal.close();
    else modal.removeAttribute("open");
  }

  function celebrate() {
    const layer = document.querySelector("#confetti-layer");
    const colors = ["#4c936c", "#d4b36d", "#78a7a5", "#9d84be", "#77ae81"];
    for (let i = 0; i < 42; i += 1) {
      const piece = document.createElement("i");
      piece.className = "confetti";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.animationDelay = `${Math.random() * 0.6}s`;
      piece.style.setProperty("--confetti", colors[i % colors.length]);
      layer.append(piece);
      window.setTimeout(() => piece.remove(), 2600);
    }
  }

  form.addEventListener("submit", submitGuess);
  giveUp.addEventListener("click", finishEarly);
  document.querySelector("#help-button").addEventListener("click", showHelp);
  document.querySelector("#stats-button").addEventListener("click", showStats);
  document.querySelector("#modal-close").addEventListener("click", closeModal);
  document.querySelector("#modal-done").addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });
  render();
})();
