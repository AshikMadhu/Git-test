(() => {
  const duration = 60;
  const questionEl = document.getElementById("question");
  const feedbackEl = document.getElementById("feedback");
  const scoreEl = document.getElementById("score");
  const streakEl = document.getElementById("streak");
  const timeEl = document.getElementById("time");
  const timerBar = document.getElementById("timer-bar");
  const timerTrack = timerBar.parentElement;
  const answersEl = document.getElementById("answers");
  const overlay = document.getElementById("game-overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayText = document.getElementById("overlay-text");
  const finalScore = document.getElementById("final-score");
  const startButton = document.getElementById("start-button");
  let score = 0;
  let streak = 0;
  let remaining = duration;
  let correctAnswer = 0;
  let level = 1;
  let timer = null;
  let locked = true;

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function makeQuestion() {
    level = Math.min(5, Math.floor(score / 50) + 1);
    const max = 10 + level * 5;
    const operations = ["+", "-", "×", "÷"];
    const operation = operations[randomInt(0, operations.length - 1)];
    let left = randomInt(2, max);
    let right = randomInt(2, max);
    if (operation === "+") correctAnswer = left + right;
    if (operation === "-") {
      if (right > left) [left, right] = [right, left];
      correctAnswer = left - right;
    }
    if (operation === "×") {
      left = randomInt(2, Math.max(3, level + 3));
      right = randomInt(2, 5 + level);
      correctAnswer = left * right;
    }
    if (operation === "÷") {
      right = randomInt(2, 5 + level);
      correctAnswer = randomInt(2, Math.max(3, level + 5));
      left = right * correctAnswer;
    }
    questionEl.textContent = `${left} ${operation} ${right}`;
    document.getElementById("level").textContent = String(level);
    feedbackEl.textContent = "Choose an answer to keep your streak going";
    feedbackEl.className = "feedback";
    makeAnswers();
    locked = false;
  }

  function makeAnswers() {
    const choices = new Set([correctAnswer]);
    while (choices.size < 4) {
      const offset = randomInt(-Math.max(5, level * 5), Math.max(5, level * 5));
      choices.add(Math.max(0, correctAnswer + (offset === 0 ? 1 : offset)));
    }
    const options = [...choices].sort(() => Math.random() - .5);
    answersEl.replaceChildren();
    options.forEach((value, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "answer-button";
      button.dataset.answer = String(value);
      button.setAttribute("aria-label", `Answer ${index + 1}: ${value}`);
      button.innerHTML = `<span class="answer-key">${index + 1}</span> ${value}`;
      answersEl.append(button);
    });
  }

  function updateStats() {
    scoreEl.textContent = String(score);
    streakEl.textContent = String(streak);
  }

  function chooseAnswer(button) {
    if (locked || remaining <= 0) return;
    locked = true;
    const selected = Number(button.dataset.answer);
    const buttons = [...answersEl.querySelectorAll("button")];
    buttons.forEach((option) => {
      option.disabled = true;
      if (Number(option.dataset.answer) === correctAnswer) option.classList.add("correct");
    });

    if (selected === correctAnswer) {
      streak++;
      const points = 10 + Math.min(streak - 1, 5) * 2;
      score += points;
      feedbackEl.textContent = streak > 2 ? `Brilliant! +${points} · ${streak} in a row` : `Correct! +${points} points`;
      feedbackEl.className = "feedback good";
      updateStats();
      window.setTimeout(() => { if (remaining > 0) makeQuestion(); }, 600);
    } else {
      streak = 0;
      button.classList.add("incorrect");
      feedbackEl.textContent = `Not quite — the answer was ${correctAnswer}`;
      feedbackEl.className = "feedback bad";
      updateStats();
      window.setTimeout(() => { if (remaining > 0) makeQuestion(); }, 850);
    }
  }

  function finishGame() {
    window.clearInterval(timer);
    timer = null;
    remaining = 0;
    locked = true;
    timeEl.textContent = "0";
    timerBar.style.width = "0%";
    timerTrack.setAttribute("aria-valuenow", "0");
    answersEl.querySelectorAll("button").forEach((button) => { button.disabled = true; });
    overlayTitle.textContent = "Time's up!";
    overlayText.textContent = `You reached level ${level} and built a streak of ${streak}.`;
    finalScore.textContent = `${score} pts`;
    finalScore.hidden = false;
    startButton.textContent = "Play again";
    overlay.hidden = false;
  }

  function startGame() {
    window.clearInterval(timer);
    score = 0;
    streak = 0;
    remaining = duration;
    locked = true;
    updateStats();
    timeEl.textContent = String(remaining);
    timerBar.style.width = "100%";
    timerTrack.setAttribute("aria-valuenow", String(duration));
    timerBar.classList.remove("urgent");
    finalScore.hidden = true;
    overlay.hidden = true;
    makeQuestion();
    timer = window.setInterval(() => {
      remaining--;
      timeEl.textContent = String(remaining);
      timerBar.style.width = `${(remaining / duration) * 100}%`;
      timerTrack.setAttribute("aria-valuenow", String(remaining));
      if (remaining <= 10) timerBar.classList.add("urgent");
      if (remaining <= 0) finishGame();
    }, 1000);
  }

  answersEl.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-answer]");
    if (button) chooseAnswer(button);
  });
  startButton.addEventListener("click", startGame);
  document.addEventListener("keydown", (event) => {
    if (overlay.hidden && /^[1-4]$/.test(event.key)) {
      const button = answersEl.querySelectorAll("button")[Number(event.key) - 1];
      if (button) chooseAnswer(button);
    }
    if (!overlay.hidden && event.key === "Enter") startGame();
  });
})();
