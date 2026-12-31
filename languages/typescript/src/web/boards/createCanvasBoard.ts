import type { Board } from "./Board.js";
import type { BoardPicture } from "./BoardPicture.js";
import { BoardStage } from "./BoardStage.js";
import type { BoardView } from "./BoardView.js";
import { bindBoardDrags } from "./bindBoardDrags.js";
import { createScenePainter } from "./createScenePainter.js";
import { getBoardPoint } from "./getBoardPoint.js";
import { getBoardView } from "./getBoardView.js";
import { getPictureFrame } from "./getPictureFrame.js";
import { setBoardStyle } from "./setBoardStyle.js";

const isMovable = ({ change, isShaking, isGlowing, motion }: BoardPicture): boolean =>
  change.kind !== "placed" || isShaking || isGlowing || motion !== null;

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
  let view: BoardView = { width: 1, height: 1, margin: 0 };
  let pictures: readonly BoardPicture[] = [];
  /** When each picture that moves began to: the first frame after its scene, null until then. */
  let starts = new Map<BoardPicture, number | null>();
  let now = 0;
  let isWaiting = false;

  const getFrame = (picture: BoardPicture): ReturnType<typeof getPictureFrame> =>
    getPictureFrame(picture, { elapsed: now - (starts.get(picture) ?? now), now });

  /** Draws every picture as it is now, and waits for the next frame while one moves. */
  const paint = (): void => {
    const frames = pictures.map((picture) => [picture, getFrame(picture)] as const);
    paintScene(view, frames);
    if (isWaiting || !frames.some(([, { isMoving }]) => isMoving)) return;
    isWaiting = true;
    requestAnimationFrame(step);
  };
  const paintScene = createScenePainter(canvas, paint);

  const step = (time: number): void => {
    isWaiting = false;
    now = time;
    starts = new Map([...starts].map(([picture, start]) => [picture, start ?? time]));
    paint();
    const fading = pictures.filter(({ change }) => change.kind === "fading");
    const gone = new Set(fading.filter((picture) => !getFrame(picture).isMoving));
    for (const { number } of gone) stage.drop(number);
    pictures = pictures.filter((picture) => !gone.has(picture));
  };

  bindHands(canvas, stage, () => view);

  return {
    draw(scene) {
      view = getBoardView(scene);
      setBoardStyle(canvas, scene, view);
      pictures = stage.show(scene);
      const moving = pictures.filter(isMovable);
      starts = new Map(moving.map((picture) => [picture, starts.get(picture) ?? null]));
      paint();
    },
  };
};
