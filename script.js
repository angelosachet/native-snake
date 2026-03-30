const GRID_SIZE = 20;
const BASE_TICK_MS = 145;
const MIN_TICK_MS = 68;

const board = document.getElementById("board");
const ctx = board.getContext("2d");

const meterEl = document.getElementById("meter");
const bestEl = document.getElementById("best");
const speedEl = document.getElementById("speed");

const overlay = document.getElementById("overlay");
const overlayText = document.getElementById("overlay-text");
const startBtn = document.getElementById("start-btn");
const pauseBtn = document.getElementById("pause-btn");
const restartBtn = document.getElementById("restart-btn");

const bestStorageKey = "viper-rush-best-score";
let bestScore = Number(localStorage.getItem(bestStorageKey) || 0);
bestEl.textContent = String(bestScore);

let snake;
let dir;
let nextDir;
let food;
let score;
let foodsEaten;
let gameOver;
let running;
let lastTick = 0;
let tickMs = BASE_TICK_MS;

const foodPulse = {
  phase: 0,
};

function resetGame() {
  snake = [
    { x: 8, y: 10 },
    { x: 7, y: 10 },
    { x: 6, y: 10 },
  ];
  dir = { x: 1, y: 0 };
  nextDir = { x: 1, y: 0 };
  food = randomFood();
  score = 0;
  foodsEaten = 0;
  gameOver = false;
  running = false;
  lastTick = 0;
  tickMs = BASE_TICK_MS;
  meterEl.textContent = "💎 0";
  speedEl.textContent = "1x";
  showOverlay("Press any arrow key or tap Start");
  draw();
}

function randomFood() {
  while (true) {
    const candidate = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };

    const occupied = snake.some((segment) => segment.x === candidate.x && segment.y === candidate.y);
    if (!occupied) {
      return candidate;
    }
  }
}

function samePos(a, b) {
  return a.x === b.x && a.y === b.y;
}

function canTurn(newDirection) {
  return dir.x + newDirection.x !== 0 || dir.y + newDirection.y !== 0;
}

function setDirectionFromInput(directionName) {
  const map = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };

  const desired = map[directionName];
  if (!desired || !canTurn(desired) || gameOver) {
    return;
  }

  nextDir = desired;
  if (!running) {
    startGame();
  }
}

function startGame() {
  if (gameOver) {
    return;
  }
  running = true;
  hideOverlay();
}

function pauseGame() {
  if (gameOver) {
    return;
  }
  running = false;
  showOverlay("Paused - press Space or Start");
}

function step() {
  dir = nextDir;
  const head = {
    x: snake[0].x + dir.x,
    y: snake[0].y + dir.y,
  };

  const hitWall = head.x < 0 || head.y < 0 || head.x >= GRID_SIZE || head.y >= GRID_SIZE;
  const hitSelf = snake.some((segment) => samePos(segment, head));

  if (hitWall || hitSelf) {
    gameOver = true;
    running = false;
    if (score > bestScore) {
      bestScore = score;
      bestEl.textContent = String(bestScore);
      localStorage.setItem(bestStorageKey, String(bestScore));
    }
    showOverlay(`Game over. Score ${score}. Press R to retry`);
    return;
  }

  snake.unshift(head);

  if (samePos(head, food)) {
    score += 10;
    foodsEaten += 1;
    meterEl.textContent = `💎 ${foodsEaten}`;
    food = randomFood();
    tickMs = Math.max(MIN_TICK_MS, tickMs - 3);

    const speedMultiplier = (BASE_TICK_MS / tickMs).toFixed(2);
    speedEl.textContent = `${speedMultiplier}x`;
  } else {
    snake.pop();
  }
}

function drawGrid(cellSize) {
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 1;

  for (let i = 1; i < GRID_SIZE; i += 1) {
    const p = i * cellSize + 0.5;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, board.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(board.width, p);
    ctx.stroke();
  }
}

function drawSnake(cellSize) {
  ctx.font = `${Math.floor(cellSize * 0.82)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  snake.forEach((segment, index) => {
    const cx = segment.x * cellSize + cellSize / 2;
    const cy = segment.y * cellSize + cellSize / 2;
    const sprite = index === 0 ? "🟢" : "🟩";
    ctx.fillText(sprite, cx, cy);
  });
}

function drawFood(cellSize, now) {
  foodPulse.phase = (now / 210) % (Math.PI * 2);
  const pulse = Math.sin(foodPulse.phase) * 0.14 + 0.86;

  const cx = food.x * cellSize + cellSize / 2;
  const cy = food.y * cellSize + cellSize / 2;
  const glowRadius = (cellSize * 0.42) * pulse;

  const glow = ctx.createRadialGradient(cx, cy, glowRadius * 0.2, cx, cy, glowRadius * 2);
  glow.addColorStop(0, "rgba(255, 79, 94, 0.72)");
  glow.addColorStop(1, "rgba(255, 79, 94, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, glowRadius * 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `${Math.floor(cellSize * 0.82)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🍎", cx, cy);
}

function draw(now = 0) {
  const cellSize = board.width / GRID_SIZE;

  const background = ctx.createLinearGradient(0, 0, board.width, board.height);
  background.addColorStop(0, "#0b1012");
  background.addColorStop(1, "#132425");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, board.width, board.height);

  drawGrid(cellSize);
  drawSnake(cellSize);
  drawFood(cellSize, now);
}

function showOverlay(message) {
  overlayText.textContent = message;
  overlay.classList.add("visible");
}

function hideOverlay() {
  overlay.classList.remove("visible");
}

function gameLoop(timestamp) {
  requestAnimationFrame(gameLoop);

  draw(timestamp);

  if (!running || gameOver) {
    return;
  }

  if (!lastTick) {
    lastTick = timestamp;
    return;
  }

  const elapsed = timestamp - lastTick;
  if (elapsed >= tickMs) {
    lastTick = timestamp;
    step();
  }
}

function handleKeydown(event) {
  const key = event.key.toLowerCase();

  if (key === " " || key === "spacebar") {
    event.preventDefault();
    if (running) {
      pauseGame();
    } else if (!gameOver) {
      startGame();
    }
    return;
  }

  if (key === "r") {
    resetGame();
    return;
  }

  const keyMap = {
    arrowup: "up",
    w: "up",
    arrowdown: "down",
    s: "down",
    arrowleft: "left",
    a: "left",
    arrowright: "right",
    d: "right",
  };

  const mapped = keyMap[key];
  if (mapped) {
    event.preventDefault();
    setDirectionFromInput(mapped);
  }
}

startBtn.addEventListener("click", () => {
  if (gameOver) {
    resetGame();
  }
  startGame();
});

pauseBtn.addEventListener("click", () => {
  if (running) {
    pauseGame();
  } else if (!gameOver) {
    startGame();
  }
});

restartBtn.addEventListener("click", resetGame);

document.addEventListener("keydown", handleKeydown);

document.querySelectorAll("[data-dir]").forEach((button) => {
  button.addEventListener("click", () => {
    setDirectionFromInput(button.dataset.dir);
  });
});

resetGame();
requestAnimationFrame(gameLoop);
