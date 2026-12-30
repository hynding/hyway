import type { Direction } from "../../core/math/geometry/Direction.js";
import type { DirectionInputOptions } from "./DirectionInputOptions.js";

/** A touch must travel at least this many pixels to count as a swipe. */
const DEFAULT_SWIPE_THRESHOLD = 24;

const DEFAULT_KEYS: Record<string, Direction> = {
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
const getDirection = (dx: number, dy: number): Direction => {
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx > 0 ? "right" : "left";
  }
  return dy > 0 ? "down" : "up";
};

/** Where the page is scrolled to. A touch that moves it was meant for the page. */
const getScroll = (): string => `${window.scrollX},${window.scrollY}`;

/** A keydown listener that reports mapped keys pressed without a modifier. */
const createKeyHandler =
  ({ keys, isIgnored }: DirectionInputOptions, onDirection: (direction: Direction) => void) =>
  (event: Event): void => {
    const keyboardEvent = event as KeyboardEvent;
    const mapped: Partial<Record<string, Direction>> = { ...DEFAULT_KEYS, ...keys };
    const direction = isIgnored?.(event) === true ? undefined : mapped[keyboardEvent.key];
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
 * Maps arrow/WASD keys and touch swipes on `target` to directions. A touch that scrolls the page is
 * no swipe.
 * Returns a function that removes the listeners.
 */
export const bindDirectionInput = (
  target: HTMLElement | Window,
  onDirection: (direction: Direction) => void,
  options: DirectionInputOptions = {},
): (() => void) => {
  const onKeyDown = createKeyHandler(options, onDirection);
  const threshold = options.swipeThreshold ?? DEFAULT_SWIPE_THRESHOLD;
  let start: { x: number; y: number; scroll: string } | null = null;

  const onTouchStart = (event: Event) => {
    const t = (event as TouchEvent).changedTouches[0];
    if (!t || options.isIgnored?.(event) === true) {
      return;
    }
    start = { x: t.clientX, y: t.clientY, scroll: getScroll() };
  };
  const onTouchEnd = (event: Event) => {
    const t = (event as TouchEvent).changedTouches[0];
    if (!start || !t) {
      return;
    }
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const isScrolled = start.scroll !== getScroll();
    start = null;
    if (isScrolled || Math.max(Math.abs(dx), Math.abs(dy)) < threshold) {
      return;
    }
    onDirection(getDirection(dx, dy));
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
