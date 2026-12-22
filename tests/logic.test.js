import test from "node:test";
import assert from "node:assert/strict";
import { addScore, autopilot, delay, MAPS, newGame, SIZE, step, turn } from "../logic.js";

const zero = () => 0;

test("wąż idzie do przodu i zachowuje długość", () => {
  const next = step(newGame({}, zero), zero);
  assert.deepEqual(next.snake[0], { x: 7, y: 10 });
  assert.equal(next.snake.length, 3);
});

test("jedzenie wydłuża węża i daje punkt", () => {
  const next = step({ ...newGame({}, zero), food: { x: 7, y: 10 } }, zero);
  assert.equal(next.snake.length, 4);
  assert.equal(next.score, 1);
});

test("co piąte jabłko pojawia się złote", () => {
  const next = step({ ...newGame({}, zero), food: { x: 7, y: 10 }, eaten: 4 }, zero);
  assert.ok(next.gold);
  assert.equal(step({ ...newGame({}, zero), gold: { x: 7, y: 10 }, goldTicks: 5 }, zero).score, 3);
});

test("nie można zawrócić, także dwoma szybkimi klawiszami", () => {
  const game = newGame({}, zero);
  assert.equal(turn(game, "left"), game);
  assert.deepEqual(turn(turn(game, "up"), "down").queue, ["up"]);
  assert.deepEqual(turn(turn(game, "up"), "left").queue, ["up", "left"]);
});

test("ściana i własny ogon kończą grę", () => {
  assert.equal(step({ ...newGame({}, zero), snake: [{ x: SIZE - 1, y: 0 }, { x: SIZE - 2, y: 0 }] }).status, "over");
  const loop = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }, { x: 7, y: 5 }];
  assert.equal(step({ ...newGame({}, zero), snake: loop }).status, "over");
});

test("można wejść na pole, które ogon właśnie zwalnia", () => {
  const loop = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }];
  assert.equal(step({ ...newGame({}, zero), snake: loop }).status, "playing");
});

test("przejście przez krawędź działa tylko w trybie bez ścian", () => {
  const snake = [{ x: SIZE - 1, y: 3 }, { x: SIZE - 2, y: 3 }];
  assert.deepEqual(step({ ...newGame({ wrap: true }, zero), snake }, zero).snake[0], { x: 0, y: 3 });
  assert.equal(step({ ...newGame({}, zero), snake }, zero).status, "over");
});

test("przeszkody zatrzymują węża i nie zasłaniają startu ani jedzenia", () => {
  for (const map of Object.keys(MAPS)) {
    const game = newGame({ map }, zero);
    const hits = (p) => game.walls.some((w) => w.x === p.x && w.y === p.y);
    assert.ok(!game.snake.some(hits) && !hits(game.food), map);
  }
  const wall = MAPS.cross[0];
  const snake = [{ x: wall.x - 1, y: wall.y }, { x: wall.x - 2, y: wall.y }];
  assert.equal(step({ ...newGame({ map: "cross" }, zero), snake }, zero).status, "over");
});

test("autopilot zdobywa co najmniej 40 punktów na każdej mapie", () => {
  let seed = 11;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (const map of Object.keys(MAPS)) {
    let game = newGame({ map }, random);
    for (let i = 0; i < 4000 && game.status === "playing" && game.score < 40; i += 1) game = step({ ...game, direction: autopilot(game), queue: [] }, random);
    assert.ok(game.score >= 40, `${map}: ${game.score}`);
  }
});

test("tempo rośnie, a poziom je zmienia", () => {
  assert.ok(delay(10) < delay(0));
  assert.ok(delay(0, "hard") < delay(0) && delay(0) < delay(0, "easy"));
});

test("tabela trzyma pięć najlepszych wyników", () => {
  const list = [3, 9, 1, 7, 5, 8, 0].reduce((all, score) => addScore(all, score, "2026-01-01"), []);
  assert.deepEqual(list.map((x) => x.score), [9, 8, 7, 5, 3]);
});
