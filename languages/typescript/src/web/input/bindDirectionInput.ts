export type SwipeDirection = "up" | "down" | "left" | "right";

export interface DirectionInputOptions {
  /** Minimum finger travel in px before a touch counts as a swipe. */
  swipeThreshold?: number;
  /** Extra keys by `KeyboardEvent.key`, e.g. `{ i: 'up' }`. */
  keys?: Record<string, SwipeDirection>;
}

/** A touch must travel at least this many pixels to count as a swipe. */
const DEFAULT_SWIPE_THRESHOLD = 24;

const DEFAULT_KEYS: Record<string, SwipeDirection> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};

/**
 * Maps arrow/WASD keys and touch swipes on `target` to directions.
 * Returns a function that removes the listeners.
 */
export const bindDirectionInput = (
  target: HTMLElement | Window,
  onDirection: (direction: SwipeDirection) => void,
  options: DirectionInputOptions = {},
): (() => void) => {
  const keys = { ...DEFAULT_KEYS, ...options.keys };
  const threshold = options.swipeThreshold ?? DEFAULT_SWIPE_THRESHOLD;
  let start: { x: number; y: number } | null = null;

  const onKeyDown = (event: Event) => {
    const e = event as KeyboardEvent;
    const direction = keys[e.key];
    if (!direction || e.metaKey || e.ctrlKey || e.altKey) {
      return;
    }
    e.preventDefault();
    onDirection(direction);
  };
  const onTouchStart = (event: Event) => {
    const t = (event as TouchEvent).changedTouches[0];
    if (!t) {
      return;
    }
    start = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (event: Event) => {
    const t = (event as TouchEvent).changedTouches[0];
    if (!start || !t) {
      return;
    }
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    start = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) {
      return;
    }
    onDirection(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  };

  target.addEventListener("keydown", onKeyDown);
  target.addEventListener("touchstart", onTouchStart, { passive: true });
  target.addEventListener("touchend", onTouchEnd);
  return () => {
    target.removeEventListener("keydown", onKeyDown);
    target.removeEventListener("touchstart", onTouchStart);
    target.removeEventListener("touchend", onTouchEnd);
  };
};
