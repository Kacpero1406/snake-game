export const SIZE = 20;
export const DIRECTIONS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const same = (a, b) => a.x === b.x && a.y === b.y;

export function freeCell(state, random) {
  const taken = new Set([...state.snake, state.food, state.gold].filter(Boolean).map((p) => p.y * SIZE + p.x));
  const free = Array.from({ length: SIZE * SIZE }, (_, i) => i).filter((i) => !taken.has(i));
  if (!free.length) return null;
  const cell = free[Math.floor(random() * free.length)];
  return { x: cell % SIZE, y: Math.floor(cell / SIZE) };
}

export function newGame(random = Math.random) {
  const state = { snake: [{ x: 6, y: 10 }, { x: 5, y: 10 }, { x: 4, y: 10 }], direction: "right", queue: [], food: null, gold: null, goldTicks: 0, eaten: 0, score: 0, status: "playing" };
  return { ...state, food: freeCell(state, random) };
}

export function turn(state, direction) {
  const last = state.queue.at(-1) ?? state.direction;
  const [ax, ay] = DIRECTIONS[last];
  const [bx, by] = DIRECTIONS[direction];
  if (state.queue.length >= 2 || last === direction || (ax + bx === 0 && ay + by === 0)) return state;
  return { ...state, queue: [...state.queue, direction] };
}

export function step(state, random = Math.random) {
  if (state.status !== "playing") return state;
  const [direction = state.direction, ...queue] = state.queue;
  const [dx, dy] = DIRECTIONS[direction];
  const head = { x: state.snake[0].x + dx, y: state.snake[0].y + dy };
  const ateFood = state.food !== null && same(head, state.food);
  const ateGold = state.gold !== null && same(head, state.gold);
  const body = ateFood || ateGold ? state.snake : state.snake.slice(0, -1);
  const hit = head.x < 0 || head.y < 0 || head.x >= SIZE || head.y >= SIZE || body.some((p) => same(p, head));
  if (hit) return { ...state, direction, queue, status: "over" };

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

export const delay = (eaten) => Math.max(65, 150 - eaten * 3);
