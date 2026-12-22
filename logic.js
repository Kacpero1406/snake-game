export const SIZE = 20;
export const DIRECTIONS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const SPEEDS = { easy: 1.35, normal: 1, hard: 0.7 };
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
export const MAPS = {
  empty: [],
  pillars: [3, 4, 15, 16].flatMap((x) => [3, 4, 15, 16].map((y) => ({ x, y }))),
  cross: [...range(3, 7), ...range(12, 16)].flatMap((n) => [{ x: n, y: 6 }, { x: n, y: 14 }]),
  rooms: range(0, 19).filter((n) => ![4, 5, 10, 14, 15].includes(n)).flatMap((n) => [{ x: 10, y: n }, { x: n, y: 13 }])
};
const same = (a, b) => a.x === b.x && a.y === b.y;
const index = (p) => p.y * SIZE + p.x;

export function freeCell(state, random) {
  const taken = new Set([...state.snake, ...state.walls, state.food, state.gold].filter(Boolean).map(index));
  const free = Array.from({ length: SIZE * SIZE }, (_, i) => i).filter((i) => !taken.has(i));
  if (!free.length) return null;
  const cell = free[Math.floor(random() * free.length)];
  return { x: cell % SIZE, y: Math.floor(cell / SIZE) };
}

export function newGame({ map = "empty", wrap = false } = {}, random = Math.random) {
  const state = {
    snake: [{ x: 6, y: 10 }, { x: 5, y: 10 }, { x: 4, y: 10 }], walls: MAPS[map], wrap, direction: "right", queue: [],
    food: null, gold: null, goldTicks: 0, eaten: 0, score: 0, status: "playing"
  };
  return { ...state, food: freeCell(state, random) };
}

export function turn(state, direction) {
  const last = state.queue.at(-1) ?? state.direction;
  const [ax, ay] = DIRECTIONS[last];
  const [bx, by] = DIRECTIONS[direction];
  if (state.queue.length >= 2 || last === direction || (ax + bx === 0 && ay + by === 0)) return state;
  return { ...state, queue: [...state.queue, direction] };
}

function move(point, direction, wrap) {
  const [dx, dy] = DIRECTIONS[direction];
  const next = { x: point.x + dx, y: point.y + dy };
  if (wrap) return { x: (next.x + SIZE) % SIZE, y: (next.y + SIZE) % SIZE };
  return next.x < 0 || next.y < 0 || next.x >= SIZE || next.y >= SIZE ? null : next;
}

export function step(state, random = Math.random) {
  if (state.status !== "playing") return state;
  const [direction = state.direction, ...queue] = state.queue;
  const head = move(state.snake[0], direction, state.wrap);
  const ateFood = head !== null && state.food !== null && same(head, state.food);
  const ateGold = head !== null && state.gold !== null && same(head, state.gold);
  const body = ateFood || ateGold ? state.snake : state.snake.slice(0, -1);
  if (head === null || [...body, ...state.walls].some((p) => same(p, head))) return { ...state, direction, queue, status: "over" };

  const next = { ...state, direction, queue, snake: [head, ...body], score: state.score + (ateFood ? 1 : 0) + (ateGold ? 3 : 0), goldTicks: Math.max(0, state.goldTicks - 1) };
  if (ateGold || next.goldTicks === 0) next.gold = null;
  if (ateFood) {
    next.eaten += 1;
    next.food = null;
    next.food = freeCell(next, random);
    if (next.food === null) return { ...next, status: "won" };
    if (next.eaten % 5 === 0) {
      next.gold = freeCell(next, random);
      next.goldTicks = 40;
    }
  }
  return next;
}

function route(snake, target, walls, wrap) {
  const blocked = new Set([...snake.slice(0, -1), ...walls].map(index));
  const seen = new Map([[index(snake[0]), null]]);
  const queue = [snake[0]];
  for (const point of queue) {
    if (same(point, target)) {
      const path = [];
      for (let entry = seen.get(index(point)); entry; entry = seen.get(index(entry.from))) path.unshift(entry.direction);
      return path;
    }
    for (const direction of Object.keys(DIRECTIONS)) {
      const next = move(point, direction, wrap);
      if (next === null || blocked.has(index(next)) || seen.has(index(next))) continue;
      seen.set(index(next), { from: point, direction });
      queue.push(next);
    }
  }
  return null;
}

function follow(state, path) {
  return path.reduce((s, direction) => step({ ...s, direction, queue: [], gold: null }, () => 0), state);
}

export function autopilot(state) {
  const canReachTail = (s) => s.status === "won" || (s.status === "playing" && route(s.snake, s.snake.at(-1), s.walls, s.wrap) !== null);
  for (const target of [state.gold, state.food].filter(Boolean)) {
    const path = route(state.snake, target, state.walls, state.wrap);
    if (path?.length && canReachTail(follow(state, path))) return path[0];
  }
  const options = Object.keys(DIRECTIONS).map((direction) => ({ direction, after: follow(state, [direction]) })).filter(({ after }) => after.status !== "over");
  const safe = options.filter(({ after }) => canReachTail(after));
  const tail = state.snake.at(-1);
  const far = ({ after }) => route(after.snake, tail, after.walls, after.wrap)?.length ?? 0;
  return (safe.length ? safe : options).sort((a, b) => far(b) - far(a))[0]?.direction ?? state.direction;
}

export const delay = (eaten, speed = "normal") => Math.round(Math.max(65, 150 - eaten * 3) * SPEEDS[speed]);

export function addScore(list, score, date) {
  return score > 0 ? [...list, { score, date }].sort((a, b) => b.score - a.score).slice(0, 5) : list;
}
