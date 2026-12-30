import type { GridPoint, GridSize } from "../../core/index.js";
import type { Board } from "./Board.js";
import type { BoardPicture } from "./BoardPicture.js";
import { BoardStage } from "./BoardStage.js";
import { createScenePainter } from "./createScenePainter.js";
import { getPictureFrame } from "./getPictureFrame.js";

const isMovable = ({ change, isShaking, isGlowing }: BoardPicture): boolean =>
  change.kind !== "placed" || isShaking || isGlowing;

/** Where on a board of `size` a click on its canvas is, in cells. */
const getClickedPoint = (
  canvas: HTMLCanvasElement,
  size: GridSize,
  event: MouseEvent,
): GridPoint => {
  const { left, top, width, height } = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - left) / width) * size.width,
    y: ((event.clientY - top) / height) * size.height,
  };
};

/**
 * A board drawn on `canvas`. A picture that is still loading is left out, and the scene is drawn
 * again once it arrives. The canvas is drawn frame by frame only while a picture moves. A click
 * presses the topmost picture under it that can be pressed.
 */
export const createCanvasBoard = (canvas: HTMLCanvasElement): Board => {
  const stage = new BoardStage();
  let size: GridSize = { width: 0, height: 0 };
  let pictures: readonly BoardPicture[] = [];
  /** When each picture that moves began to: the first frame after its scene, null until then. */
  let starts = new Map<BoardPicture, number | null>();
  let now = 0;
  let isWaiting = false;

  const getFrame = (picture: BoardPicture): ReturnType<typeof getPictureFrame> =>
    getPictureFrame(picture, now - (starts.get(picture) ?? now));

  /** Draws every picture as it is now, and waits for the next frame while one moves. */
  const paint = (): void => {
    const frames = pictures.map((picture) => [picture, getFrame(picture)] as const);
    paintScene(size, frames);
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

  canvas.addEventListener("click", (event) => {
    stage.findPressAt(getClickedPoint(canvas, size, event))?.();
  });

  return {
    draw(scene) {
      ({ size } = scene);
      pictures = stage.show(scene);
      const moving = pictures.filter(isMovable);
      starts = new Map(moving.map((picture) => [picture, starts.get(picture) ?? null]));
      paint();
    },
  };
};
