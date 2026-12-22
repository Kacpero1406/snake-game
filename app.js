import { delay, newGame, SIZE, step, turn } from "./logic.js";

const $ = (id) => document.getElementById(id);
const canvas = $("board");
const context = canvas.getContext("2d");
const KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
let state = newGame();
let running = false;
let timer = 0;
let best = 0;
let touch = null;
try { best = Number(localStorage.getItem("snake-best")) || 0; } catch { best = 0; }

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
  state.snake.forEach((p, i) => context[i ? "lineTo" : "moveTo"]((p.x + 0.5) * size, (p.y + 0.5) * size));
  context.stroke();
  const [head, neck] = state.snake;
  const dx = head.x - neck.x;
  const dy = head.y - neck.y;
  for (const side of [-1, 1]) {
    context.fillStyle = "#0c2410";
    context.beginPath();
    context.arc((head.x + 0.5 + dx * 0.14 - dy * side * 0.17) * size, (head.y + 0.5 + dy * 0.14 + dx * side * 0.17) * size, size * 0.09, 0, Math.PI * 2);
    context.fill();
  }
  $("score").textContent = state.score;
  $("best").textContent = best;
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

function tick() {
  state = step(state);
  if (state.score > best) {
    best = state.score;
    try { localStorage.setItem("snake-best", String(best)); } catch { best = state.score; }
  }
  draw();
  if (state.status === "over") show("Koniec gry", `Zdobyte punkty: ${state.score}`, "Jeszcze raz");
  else if (state.status === "won") show("Wygrana!", "Cała plansza jest Twoja.", "Jeszcze raz");
  else timer = setTimeout(tick, delay(state.eaten));
}

function play() {
  if (state.status !== "playing") state = newGame();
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
draw();
