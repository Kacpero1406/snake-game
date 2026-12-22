import { addScore, autopilot, delay, DIRECTIONS, newGame, SIZE, step, turn } from "./logic.js";
import { $, el, read, write } from "./ui.js";

const canvas = $("board");
const context = canvas.getContext("2d");
const KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
const MODES = { map: ["empty", "pillars", "cross", "rooms"], speed: ["easy", "normal", "hard"] };
let state = newGame();
let running = false;
let assisted = false;
let timer = 0;
let touch = null;
let scores = {};
try { scores = JSON.parse(read("snake-scores")) ?? {}; } catch { scores = {}; }

const settings = () => ({ map: $("map").value, speed: $("speed").value, wrap: $("wrap").checked });
const board = () => { const { map, speed, wrap } = settings(); return `${map}-${speed}-${wrap ? "bez-scian" : "sciany"}`; };
const ranking = () => (Array.isArray(scores[board()]) ? scores[board()].filter((x) => Number.isInteger(x?.score)) : []);

function renderRanking() {
  const list = ranking();
  $("ranking").replaceChildren(...(list.length ? list.map((x) => el("li", {}, el("b", { textContent: x.score }), ` · ${String(x.date)}`)) : [el("li", { className: "empty", textContent: "Brak wyników dla tych ustawień." })]));
}

function restart() {
  state = newGame(settings());
  assisted = $("auto").checked;
  renderRanking();
  draw();
}

function draw() {
  const ratio = devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const size = width / SIZE;
  canvas.width = canvas.height = Math.round(width * ratio);
  context.scale(ratio, ratio);
  for (let y = 0; y < SIZE; y += 1) for (let x = 0; x < SIZE; x += 1) {
    context.fillStyle = (x + y) % 2 ? "#16301c" : "#19361f";
    context.fillRect(x * size, y * size, size + 1, size + 1);
  }
  for (const wall of state.walls) {
    context.fillStyle = "#5b6b61";
    context.beginPath();
    context.roundRect(wall.x * size + 1, wall.y * size + 1, size - 2, size - 2, size * 0.18);
    context.fill();
  }
  const apple = (p, color) => {
    context.fillStyle = color;
    context.beginPath();
    context.arc((p.x + 0.5) * size, (p.y + 0.55) * size, size * 0.36, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#7ccf6a";
    context.fillRect((p.x + 0.5) * size, (p.y + 0.06) * size, size * 0.12, size * 0.2);
  };
  if (state.food) apple(state.food, "#ec5545");
  if (state.gold && (state.goldTicks > 12 || state.goldTicks % 2)) apple(state.gold, "#ffc93c");
  context.lineCap = context.lineJoin = "round";
  context.strokeStyle = "#7ddb7f";
  context.lineWidth = size * 0.74;
  context.beginPath();
  state.snake.forEach((p, i) => {
    const previous = state.snake[i - 1];
    const joined = previous && Math.abs(previous.x - p.x) + Math.abs(previous.y - p.y) === 1;
    if (!joined) context.moveTo((p.x + 0.5) * size, (p.y + 0.5) * size);
    context.lineTo((p.x + 0.5) * size, (p.y + 0.5) * size);
  });
  context.stroke();
  const [head] = state.snake;
  const [dx, dy] = DIRECTIONS[state.direction];
  for (const side of [-1, 1]) {
    context.fillStyle = "#0c2410";
    context.beginPath();
    context.arc((head.x + 0.5 + dx * 0.14 - dy * side * 0.17) * size, (head.y + 0.5 + dy * 0.14 + dx * side * 0.17) * size, size * 0.09, 0, Math.PI * 2);
    context.fill();
  }
  $("score").textContent = state.score;
  $("best").textContent = ranking()[0]?.score ?? 0;
}

function show(title, text, button) {
  running = false;
  clearTimeout(timer);
  $("title").textContent = title;
  $("text").textContent = text;
  $("play").textContent = button;
  $("overlay").hidden = false;
  $("play").focus();
}

function finish(title, text) {
  if (!assisted) {
    scores[board()] = addScore(ranking(), state.score, new Date().toLocaleDateString("pl-PL"));
    write("snake-scores", JSON.stringify(scores));
  }
  renderRanking();
  draw();
  show(title, assisted ? `${text} Wynik z autopilotem nie trafia do tabeli.` : text, "Jeszcze raz");
}

function tick() {
  if ($("auto").checked) {
    assisted = true;
    state = { ...state, direction: autopilot(state), queue: [] };
  }
  state = step(state);
  draw();
  if (state.status === "over") finish("Koniec gry", `Zdobyte punkty: ${state.score}.`);
  else if (state.status === "won") finish("Wygrana!", "Cała plansza jest Twoja.");
  else timer = setTimeout(tick, delay(state.eaten, $("speed").value));
}

function play() {
  if (state.status !== "playing") restart();
  $("overlay").hidden = true;
  $("play").blur();
  running = true;
  clearTimeout(timer);
  timer = setTimeout(tick, 200);
  draw();
}

function pause() {
  if (running) show("Pauza", "Spacja albo przycisk wznawia grę.", "Graj dalej");
}

$("play").addEventListener("click", play);
addEventListener("keydown", (event) => {
  if (event.target.matches("select, input")) return;
  if (event.code === "Space") {
    event.preventDefault();
    if (!event.repeat) (running ? pause : play)();
  } else if (KEYS[event.code]) {
    event.preventDefault();
    if (running) state = turn(state, KEYS[event.code]);
  }
});
canvas.addEventListener("pointerdown", (event) => { touch = { x: event.clientX, y: event.clientY }; canvas.setPointerCapture(event.pointerId); });
canvas.addEventListener("pointermove", (event) => {
  if (!touch || !running) return;
  const dx = event.clientX - touch.x;
  const dy = event.clientY - touch.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  state = turn(state, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  touch = { x: event.clientX, y: event.clientY };
});
for (const name of ["pointerup", "pointercancel"]) canvas.addEventListener(name, () => { touch = null; });
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
addEventListener("resize", draw);
try {
  const saved = JSON.parse(read("snake-settings")) ?? {};
  for (const [id, allowed] of Object.entries(MODES)) if (allowed.includes(saved[id])) $(id).value = saved[id];
  $("wrap").checked = saved.wrap === true;
} catch { $("wrap").checked = false; }
for (const id of ["map", "speed", "wrap"]) $(id).addEventListener("change", () => {
  write("snake-settings", JSON.stringify(settings()));
  restart();
  show("Gotowy?", "Zmiana ustawień zaczyna nową grę.", "Graj");
});
restart();
