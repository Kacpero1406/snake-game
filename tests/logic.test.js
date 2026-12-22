import test from "node:test";
import assert from "node:assert/strict";
import { newGame, SIZE, step, turn } from "../logic.js";

const zero = () => 0;

test("wąż idzie do przodu i zachowuje długość", () => {
  const next = step(newGame(zero), zero);
  assert.deepEqual(next.snake[0], { x: 7, y: 10 });
  assert.equal(next.snake.length, 3);
});

test("jedzenie wydłuża węża i daje punkt", () => {
  const next = step({ ...newGame(zero), food: { x: 7, y: 10 } }, zero);
  assert.equal(next.snake.length, 4);
  assert.equal(next.score, 1);
});

test("co piąte jabłko pojawia się złote", () => {
  const next = step({ ...newGame(zero), food: { x: 7, y: 10 }, eaten: 4 }, zero);
  assert.ok(next.gold);
  assert.equal(step({ ...newGame(zero), gold: { x: 7, y: 10 }, goldTicks: 5 }, zero).score, 3);
});

test("nie można zawrócić, także dwoma szybkimi klawiszami", () => {
  const game = newGame(zero);
  assert.equal(turn(game, "left"), game);
  assert.deepEqual(turn(turn(game, "up"), "down").queue, ["up"]);
  assert.deepEqual(turn(turn(game, "up"), "left").queue, ["up", "left"]);
});

test("ściana i własny ogon kończą grę", () => {
  assert.equal(step({ ...newGame(zero), snake: [{ x: SIZE - 1, y: 0 }, { x: SIZE - 2, y: 0 }] }).status, "over");
  const loop = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }, { x: 7, y: 5 }];
  assert.equal(step({ ...newGame(zero), snake: loop }).status, "over");
});

test("można wejść na pole, które ogon właśnie zwalnia", () => {
  const loop = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }];
  assert.equal(step({ ...newGame(zero), snake: loop }).status, "playing");
});
