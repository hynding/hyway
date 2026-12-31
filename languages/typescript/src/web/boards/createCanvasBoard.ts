import type { Board } from "./Board.js";
import type { BoardPicture } from "./BoardPicture.js";
import { BoardStage } from "./BoardStage.js";
import type { BoardView } from "./BoardView.js";
import { bindBoardDrags } from "./bindBoardDrags.js";
import { createScenePainter } from "./createScenePainter.js";
import { getBoardPoint } from "./getBoardPoint.js";
import { getBoardView } from "./getBoardView.js";
import { getPictureFrame } from "./getPictureFrame.js";
import { isLeavingPicture } from "./isLeavingPicture.js";
import { setBoardStyle } from "./setBoardStyle.js";

const isMovable = ({ change, isShaking, isGlowing, motion }: BoardPicture): boolean =>
  change.kind !== "placed" || isShaking || isGlowing || motion !== null;

/** When each beginning of what moves was: the first frame after its scene, null until then. */
type Starts = ReadonlyMap<number, number | null>;

/** The starts of what moves among `pictures`, those already known as they were `before`. */
const getStarts = (pictures: readonly BoardPicture[], before: Starts): Starts =>
  new Map(
    pictures
      .filter(isMovable)
      .map(({ beginning }) => [beginning, before.get(beginning) ?? null] as const),
  );

/**
 * Has the scene hear where the player points on `canvas`, and the pictures of `stage` swipes, and
 * clicks once those are told apart.
 */
const bindHands = (
  canvas: HTMLCanvasElement,
  stage: BoardStage,
  getView: () => BoardView,
): void => {
  bindBoardDrags(canvas, stage, getView);
  canvas.addEventListener("click", (event) => {
    stage.findPressAt(getBoardPoint(canvas, getView(), event))?.();
  });
};

/**
 * A board drawn on `canvas`. A picture that is still loading is left out, and the scene is drawn
 * again once it arrives. The canvas is drawn frame by frame only while a picture moves. A click
 * presses the topmost picture under it that can be pressed.
 */
export const createCanvasBoard = (canvas: HTMLCanvasElement): Board => {
  const stage = new BoardStage();
  let view: BoardView = { width: 1, height: 1, margin: 0, reach: 1 };
  let pictures: readonly BoardPicture[] = [];
  let starts: Starts = new Map();
  let now = 0;
  let isWaiting = false;

  const getFrame = (picture: BoardPicture): ReturnType<typeof getPictureFrame> => {
    const elapsed = now - (starts.get(picture.beginning) ?? now);
    return getPictureFrame(picture, { elapsed, now, reach: view.reach });
  };

  /** Draws every picture as it is now, and waits for the next frame while one moves. */
  const paint = (): void => {
    const frames = pictures.map((picture) => [picture, getFrame(picture)] as const);
    paintScene(view, frames);
    if (isWaiting || !frames.some(([, { isMoving }]) => isMoving)) return;
    isWaiting = true;
    requestAnimationFrame(step);
  };
  const paintScene = createScenePainter(canvas, paint);

  const isGone = (picture: BoardPicture): boolean =>
    isLeavingPicture(picture) && !getFrame(picture).isMoving;

  const step = (time: number): void => {
    isWaiting = false;
    now = time;
    starts = new Map([...starts].map(([beginning, start]) => [beginning, start ?? time]));
    paint();
    for (const { number } of pictures.filter(isGone)) stage.drop(number);
    pictures = pictures.filter((picture) => !isGone(picture));
  };

  bindHands(canvas, stage, () => view);

  return {
    draw(scene) {
      view = getBoardView(scene);
      setBoardStyle(canvas, scene, view);
      pictures = stage.show(scene);
      starts = getStarts(pictures, starts);
      // A frame that is waited for draws this scene too.
      if (!isWaiting) paint();
    },
  };
};
