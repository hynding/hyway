import { PAGE_LEAVE_MESSAGE } from "./PAGE_LEAVE_MESSAGE.js";

/**
 * Calls `onLeave` when the page is no longer being looked at: its browser tab is hidden, or the
 * page around its frame posts `PAGE_LEAVE_MESSAGE`. A frame hidden by its page is told nothing by
 * the browser, and its timers keep running. Returns a function that removes the listeners.
 */
export const bindPageLeave = (target: Window, onLeave: () => void): (() => void) => {
  const onVisibilityChange = (): void => {
    if (target.document.hidden) onLeave();
  };
  const onMessage = (event: MessageEvent): void => {
    if (event.origin === target.location.origin && event.data === PAGE_LEAVE_MESSAGE) onLeave();
  };

  target.document.addEventListener("visibilitychange", onVisibilityChange);
  target.addEventListener("message", onMessage);
  return () => {
    target.document.removeEventListener("visibilitychange", onVisibilityChange);
    target.removeEventListener("message", onMessage);
  };
};
