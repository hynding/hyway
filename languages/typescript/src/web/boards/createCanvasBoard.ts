import type { GridSize } from "../../core/index.js";
import type { Board } from "./Board.js";
import type { BoardPicture } from "./BoardPicture.js";
import { BoardStage } from "./BoardStage.js";
import { createScenePainter } from "./createScenePainter.js";
import { getPictureFrame } from "./getPictureFrame.js";

/**
 * A board drawn on `canvas`. A picture that is still loading is left out, and the scene is drawn
 * again once it arrives. The canvas is drawn frame by frame only while a picture moves.
 */
export const createCanvasBoard = (canvas: HTMLCanvasElement): Board => {
  const stage = new BoardStage();
  let size: GridSize = { width: 0, height: 0 };
  let pictures: readonly BoardPicture[] = [];
  /** When each picture that moves began to: the first frame after its scene, null until then. */
  let starts = new Map<BoardPicture, number | null>();
  let now = 0;
  let isWaiting = false;

  /** Draws every picture as it is now, and waits for the next frame while one moves. */
  const paint = (): void => {
    const frames = pictures.map((picture) => {
      const { url, turn = 0 } = picture.sprite;
      return { ...getPictureFrame(picture, now - (starts.get(picture) ?? now)), url, turn };
    });
    paintScene(size, frames);
    if (isWaiting || !frames.some(({ isMoving }) => isMoving)) return;
    isWaiting = true;
    requestAnimationFrame(step);
  };
  const paintScene = createScenePainter(canvas, paint);

  const step = (time: number): void => {
    isWaiting = false;
    now = time;
    starts = new Map([...starts].map(([picture, start]) => [picture, start ?? time]));
    paint();
    const isGone = (picture: BoardPicture): boolean =>
      picture.change.kind === "fading" &&
      !getPictureFrame(picture, now - (starts.get(picture) ?? now)).isMoving;
    for (const { number } of pictures.filter(isGone)) stage.drop(number);
    pictures = pictures.filter((picture) => !isGone(picture));
  };

  return {
    draw(scene) {
      ({ size } = scene);
      pictures = stage.show(scene);
      const moving = pictures.filter(({ change }) => change.kind !== "placed");
      starts = new Map(moving.map((picture) => [picture, starts.get(picture) ?? null]));
      paint();
    },
  };
};
