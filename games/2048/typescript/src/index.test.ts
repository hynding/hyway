import test from "node:test";
import assert from "node:assert/strict";
import { getSeededRandom as createRng } from "hyway/core";
import { canMove, continueGame, fromGrid, move, newGame, slide, toGrid } from "./index.ts";

test("slides and merges once per pair", () => {
  const s = fromGrid([[2, 2, 2, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  const r = slide(s, "left");
  assert.deepEqual(toGrid(r.state)[0], [4, 4, 0, 0]);
  assert.equal(r.scoreGained, 8);
});

test("merge uses the leading tiles first", () => {
  const s = fromGrid([[2, 2, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  assert.deepEqual(toGrid(slide(s, "right").state)[0], [0, 0, 2, 4]);
});

test("vertical moves", () => {
  const s = fromGrid([[2, 0, 0, 0], [2, 0, 0, 0], [4, 0, 0, 0], [0, 0, 0, 0]]);
  assert.deepEqual(toGrid(slide(s, "down").state).map((r) => r[0]), [0, 0, 4, 4]);
});

test("no-op move spawns nothing", () => {
  const s = fromGrid([[2, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  const r = move(s, "left", createRng(1));
  assert.equal(r.moved, false);
  assert.equal(r.state.tiles.length, 1);
});

test("move spawns a tile and emits events", () => {
  const { state } = newGame(createRng(7));
  assert.equal(state.tiles.length, 2);
  const s = fromGrid([[0, 0, 0, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  const r = move(s, "left", createRng(3));
  assert.ok(r.moved);
  assert.ok(r.events.some((e) => e.type === "spawn"));
  assert.equal(r.state.tiles.length, 2);
});

test("detects loss and win/continue", () => {
  const lost = fromGrid([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]);
  assert.equal(canMove(lost), false);
  assert.equal(lost.status, "lost");
  const won = fromGrid([[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  const r = move(won, "left", createRng(1));
  assert.equal(r.state.status, "won");
  assert.equal(continueGame(r.state).status, "playing");
});

test("deterministic with the same seed", () => {
  assert.deepEqual(toGrid(newGame(createRng(42)).state), toGrid(newGame(createRng(42)).state));
});

test("configurable start tiles", () => {
  assert.equal(newGame(createRng(1), { startTiles: 3, extraStartTiles: 2 }).state.tiles.length, 5);
  for (let seed = 0; seed < 20; seed++) {
    const n = newGame(createRng(seed), { extraStartTiles: 3, randomStartTiles: true }).state.tiles.length;
    assert.ok(n >= 2 && n <= 5);
  }
});
