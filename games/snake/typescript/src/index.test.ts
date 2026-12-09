import test from "node:test";
import assert from "node:assert/strict";
import { getSeededRandom as createRng } from "hyway/core";
import { newGame, setDirection, start, tick, tickIntervalMs, togglePause } from "./index.ts";
import type { GameState } from "./index.ts";

const rng = createRng(1);
const fresh = (o = {}) => start(newGame(rng, { width: 8, height: 8, ...o }).state);

test("moves forward one cell per tick", () => {
  const s = fresh();
  const r = tick(s, rng);
  assert.equal(r.state.snake[0].x, s.snake[0].x + 1);
  assert.equal(r.state.snake.length, s.snake.length);
});

test("does nothing when not playing", () => {
  const s = newGame(rng).state;
  assert.equal(tick(s, rng).state, s);
  const p = togglePause(start(s));
  assert.equal(tick(p, rng).state, p);
});

test("ignores reversal and queues buffered turns", () => {
  let s = fresh();
  assert.equal(setDirection(s, "left"), s);
  s = setDirection(setDirection(s, "up"), "left");
  assert.deepEqual(s.inputQueue, ["up", "left"]);
  s = tick(s, rng).state;
  assert.equal(s.direction, "up");
  s = tick(s, rng).state;
  assert.equal(s.direction, "left");
});

test("eating grows, scores and respawns food", () => {
  let s = fresh();
  const head = s.snake[0];
  s = { ...s, food: { x: head.x + 1, y: head.y } };
  const r = tick(s, rng);
  assert.equal(r.state.snake.length, s.snake.length + 1);
  assert.equal(r.state.score, 10);
  assert.ok(r.events.some((e) => e.type === "eat"));
  assert.ok(r.state.food && !r.state.snake.some((p) => p.x === r.state.food!.x && p.y === r.state.food!.y));
  assert.ok(tickIntervalMs(r.state) < tickIntervalMs(s));
});

test("dies on wall unless wrapping", () => {
  let s = fresh();
  for (let i = 0; i < 10 && s.status === "playing"; i++) s = tick(s, rng).state;
  assert.equal(s.status, "lost");
  assert.equal(s.deathReason, "wall");

  let w = fresh({ wrap: true });
  for (let i = 0; i < 10; i++) w = tick(w, rng).state;
  assert.equal(w.status, "playing");
});

test("dies on self collision, but may enter the vacating tail cell", () => {
  const base = fresh();
  const coil: GameState = {
    ...base,
    snake: [{ x: 3, y: 3 }, { x: 3, y: 4 }, { x: 4, y: 4 }, { x: 4, y: 3 }],
    direction: "right",
    food: { x: 0, y: 0 },
  };
  // Head moving right enters the tail cell (4,3), which is vacated this tick.
  assert.equal(tick(coil, rng).state.status, "playing");
  const longer: GameState = { ...coil, snake: [...coil.snake, { x: 5, y: 3 }] };
  const r = tick(longer, rng);
  assert.equal(r.state.status, "lost");
  assert.equal(r.state.deathReason, "self");
});

test("wins when the board is full", () => {
  let s = fresh({ width: 4, height: 1, initialLength: 3 });
  s = { ...s, snake: [{ x: 2, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 0 }], food: { x: 3, y: 0 } };
  const r = tick(s, rng);
  assert.equal(r.state.status, "won");
});
