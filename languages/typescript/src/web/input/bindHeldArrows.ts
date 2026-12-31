import type { Direction } from "../../core/math/geometry/Direction.js";
import type { Vector } from "../../core/math/geometry/Vector.js";

/** The keys that point a way, by their `KeyboardEvent.code`. */
const WAYS: Readonly<Partial<Record<string, Direction>>> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
};

/** Where keys that are held point together. Two that point opposite ways point nowhere. */
const getHeld = (codes: ReadonlySet<string>): Vector => {
  const ways = new Set([...codes].map((code) => WAYS[code]));
  return {
    x: Number(ways.has("right")) - Number(ways.has("left")),
    y: Number(ways.has("down")) - Number(ways.has("up")),
  };
};

const hasModifier = ({ metaKey, ctrlKey, altKey }: KeyboardEvent): boolean =>
  metaKey || ctrlKey || altKey;

/**
 * Tells `onHeld` where the arrow keys and WASD point together, each time that changes: -1, 0 or 1
 * across and down, so two keys point between their ways. When `target` is left, every key counts
 * as let go of, since the page is not told of that. `isIgnored` says which presses are meant for
 * something else; none when it is left out. Returns a function that removes the listeners.
 */
export const bindHeldArrows = (
  target: Window,
  onHeld: (held: Vector) => void,
  isIgnored?: (event: KeyboardEvent) => boolean,
): (() => void) => {
  const codes = new Set<string>();
  let held: Vector = { x: 0, y: 0 };

  const update = (): void => {
    const next = getHeld(codes);
    if (next.x === held.x && next.y === held.y) return;
    held = next;
    onHeld(held);
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (WAYS[event.code] === undefined || hasModifier(event) || isIgnored?.(event) === true) return;
    event.preventDefault();
    codes.add(event.code);
    update();
  };
  const onKeyUp = ({ code }: KeyboardEvent): void => {
    codes.delete(code);
    update();
  };
  const onBlur = (): void => {
    codes.clear();
    update();
  };

  target.addEventListener("keydown", onKeyDown);
  target.addEventListener("keyup", onKeyUp);
  target.addEventListener("blur", onBlur);
  return () => {
    target.removeEventListener("keydown", onKeyDown);
    target.removeEventListener("keyup", onKeyUp);
    target.removeEventListener("blur", onBlur);
  };
};
