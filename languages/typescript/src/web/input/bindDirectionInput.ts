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

/** The direction of a swipe: along whichever axis it travelled further. */
const getSwipeDirection = (dx: number, dy: number): SwipeDirection => {
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx > 0 ? "right" : "left";
  }
  return dy > 0 ? "down" : "up";
};

/** A keydown listener that reports mapped keys pressed without a modifier. */
const createKeyHandler =
  (
    keys: Partial<Record<string, SwipeDirection>>,
    onDirection: (direction: SwipeDirection) => void,
  ) =>
  (event: Event): void => {
    const keyboardEvent = event as KeyboardEvent;
    const direction = keys[keyboardEvent.key];
    if (
      direction === undefined ||
      keyboardEvent.metaKey ||
      keyboardEvent.ctrlKey ||
      keyboardEvent.altKey
    ) {
      return;
    }
    keyboardEvent.preventDefault();
    onDirection(direction);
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
  const onKeyDown = createKeyHandler({ ...DEFAULT_KEYS, ...options.keys }, onDirection);
  const threshold = options.swipeThreshold ?? DEFAULT_SWIPE_THRESHOLD;
  let start: { x: number; y: number } | null = null;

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
    onDirection(getSwipeDirection(dx, dy));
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
