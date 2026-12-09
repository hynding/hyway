import test from "node:test";
import assert from "node:assert/strict";
import { createRng, pickRandom } from "./index.ts";

test("createRng is deterministic and in [0, 1)", () => {
  const a = createRng(5);
  const b = createRng(5);
  for (let i = 0; i < 100; i++) {
    const v = a();
    assert.equal(v, b());
    assert.ok(v >= 0 && v < 1);
  }
});

test("pickRandom handles empty lists and stays in range", () => {
  assert.equal(pickRandom([], createRng(1)), null);
  assert.equal(pickRandom(["a", "b", "c"], () => 0.999999), "c");
  assert.equal(pickRandom(["a", "b", "c"], () => 0), "a");
});
