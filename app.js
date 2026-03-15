const arena = document.getElementById("arena");
const timeLeftEl = document.getElementById("time-left");
const scoreEl = document.getElementById("score");
const waveEl = document.getElementById("wave");
const statusEl = document.getElementById("status");
const startButton = document.getElementById("start-button");
const retryButton = document.getElementById("retry-button");

const RUN_SECONDS = 30;
const SPARKS_PER_WAVE = 14;
const COLLECT_RADIUS = 24;

const state = {
  running: false,
  score: 0,
  wave: 1,
  remainingMs: RUN_SECONDS * 1000,
  pointerActive: false,
  sparks: [],
  rafId: 0,
  startedAt: 0,
  lastFrameAt: 0
};

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function buildSpark(x, y) {
  const el = document.createElement("div");
  el.className = "spark";
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  arena.appendChild(el);
  return { x, y, el, collected: false };
}

function spawnWave() {
  const rect = arena.getBoundingClientRect();
  const margin = 20;

  state.sparks.forEach((spark) => spark.el.remove());
  state.sparks = [];

  for (let i = 0; i < SPARKS_PER_WAVE; i += 1) {
    const x = randomBetween(margin, rect.width - margin);
    const y = randomBetween(margin, rect.height - margin);
    state.sparks.push(buildSpark(x, y));
  }

  waveEl.textContent = String(state.wave);
}

function updateHud() {
  timeLeftEl.textContent = (state.remainingMs / 1000).toFixed(1);
  scoreEl.textContent = String(state.score);
  waveEl.textContent = String(state.wave);
}

function resetTraceDots() {
  arena.querySelectorAll(".trace-dot").forEach((dot) => dot.remove());
}

function drawTraceDot(x, y) {
  const dot = document.createElement("div");
  dot.className = "trace-dot";
  dot.style.left = `${x}px`;
  dot.style.top = `${y}px`;
  arena.appendChild(dot);
  window.setTimeout(() => dot.remove(), 240);
}

function collectAt(pointX, pointY) {
  let collectedNow = 0;

  state.sparks.forEach((spark) => {
    if (spark.collected) {
      return;
    }

    const dx = spark.x - pointX;
    const dy = spark.y - pointY;
    const dist = Math.hypot(dx, dy);

    if (dist <= COLLECT_RADIUS) {
      spark.collected = true;
      spark.el.remove();
      collectedNow += 1;
    }
  });

  if (collectedNow > 0) {
    state.score += collectedNow;
    scoreEl.textContent = String(state.score);
  }

  if (state.sparks.every((spark) => spark.collected)) {
    state.wave += 1;
    statusEl.textContent = `Wave ${state.wave - 1} cleared. Keep sweeping.`;
    spawnWave();
  }
}

function stopRun() {
  state.running = false;
  state.pointerActive = false;
  cancelAnimationFrame(state.rafId);
  startButton.disabled = false;
  retryButton.disabled = false;
  statusEl.classList.remove("warn");
  statusEl.textContent = `Time up. Final score: ${state.score}`;
}

function tick(now) {
  if (!state.running) {
    return;
  }

  const elapsed = now - state.lastFrameAt;
  state.lastFrameAt = now;
  state.remainingMs = Math.max(0, state.remainingMs - elapsed);
  updateHud();

  if (state.remainingMs <= 0) {
    stopRun();
    return;
  }

  if (state.remainingMs <= 5000) {
    statusEl.classList.add("warn");
    statusEl.textContent = "Last 5 seconds. Sweep fast.";
  }

  state.rafId = requestAnimationFrame(tick);
}

function getArenaPoint(event) {
  const rect = arena.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  return { x, y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
}

function beginRun() {
  resetTraceDots();
  state.running = true;
  state.pointerActive = false;
  state.score = 0;
  state.wave = 1;
  state.remainingMs = RUN_SECONDS * 1000;
  updateHud();
  spawnWave();

  startButton.disabled = true;
  retryButton.disabled = true;
  statusEl.classList.remove("warn");
  statusEl.textContent = "Run started. Drag to sweep sparks.";

  state.startedAt = performance.now();
  state.lastFrameAt = state.startedAt;
  state.rafId = requestAnimationFrame(tick);
}

startButton.addEventListener("click", beginRun);
retryButton.addEventListener("click", beginRun);

arena.addEventListener("pointerdown", (event) => {
  if (!state.running) {
    return;
  }

  const point = getArenaPoint(event);
  if (!point.inside) {
    return;
  }

  state.pointerActive = true;
  arena.setPointerCapture(event.pointerId);
  drawTraceDot(point.x, point.y);
  collectAt(point.x, point.y);
});

arena.addEventListener("pointermove", (event) => {
  if (!state.running || !state.pointerActive) {
    return;
  }

  const point = getArenaPoint(event);
  if (!point.inside) {
    return;
  }

  drawTraceDot(point.x, point.y);
  collectAt(point.x, point.y);
});

arena.addEventListener("pointerup", () => {
  state.pointerActive = false;
});

arena.addEventListener("pointercancel", () => {
  state.pointerActive = false;
});

updateHud();
spawnWave();
statusEl.textContent = "Press Start Run, then drag to sweep.";
