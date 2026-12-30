import type { BoardScene } from "../boards/BoardScene.js";
import { getSceneMs } from "../boards/getSceneMs.js";
import type { GamePage } from "./GamePage.js";

/** Waits for the step after a scene for as long as the page plays, and no longer. */
type FollowScene<Snapshot> = (snapshot: Snapshot, scene: BoardScene) => void;

/**
 * Has the step after a scene come once `waitMs` milliseconds have passed since its first frame,
 * with which its pictures begin to move. Gives what calls it off.
 */
const waitFor = (step: () => void, waitMs: number): (() => void) => {
  let timer = 0;
  const frame = requestAnimationFrame(() => {
    timer = window.setTimeout(step, waitMs);
  });
  return () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
  };
};

/**
 * What plays out the steps of a page, one moment of its scene after another. A step that is waited
 * for comes when it was going to, however often its moment is shown. `run` does an action and shows
 * its outcome.
 */
export const createStepper = <Snapshot>(
  steps: GamePage<Snapshot>["steps"],
  run: (action: () => void) => void,
): FollowScene<Snapshot> => {
  let stop: (() => void) | null = null;
  let moment: unknown = undefined;

  return (snapshot, scene) => {
    const isPlaying = steps?.isPlaying(snapshot) === true;
    if (isPlaying && stop !== null && scene.moment === moment) return;
    stop?.();
    stop = null;
    if (!isPlaying) return;
    ({ moment } = scene);
    stop = waitFor(() => {
      stop = null;
      run(() => {
        steps.next();
      });
    }, getSceneMs(scene));
  };
};
