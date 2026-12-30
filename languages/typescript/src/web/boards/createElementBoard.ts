import type { Board } from "./Board.js";
import type { BoardPicture } from "./BoardPicture.js";
import type { BoardScene } from "./BoardScene.js";
import { BoardStage } from "./BoardStage.js";
import { createPictureFiller } from "./createPictureFiller.js";
import { PlacedImage } from "./PlacedImage.js";

/** Puts the images in the order they lie in, one already in its place left alone, and no others. */
const showImages = (root: HTMLElement, images: readonly PlacedImage[]): void => {
  const kept = new Set<Element>(images.map(({ image }) => image));
  for (const old of [...root.children]) if (!kept.has(old)) old.remove();
  let place = root.firstChild;
  for (const { image } of images) {
    if (image === place) place = place.nextSibling;
    else root.insertBefore(image, place);
  }
};

/** Gives the board the shape of a scene, and edges that cut off a repeated picture, which is wider. */
const shapeBoard = ({ style }: HTMLElement, { size, sprites }: BoardScene): void => {
  style.aspectRatio = `${size.width} / ${size.height}`;
  if (sprites.some(({ scrolledBy }) => scrolledBy !== undefined)) style.overflow = "hidden";
};

/** The image a picture has, or a new one where it has none or one that is pressed otherwise. */
const getPlaced = (
  known: PlacedImage | undefined,
  picture: BoardPicture,
  stage: BoardStage,
): PlacedImage => {
  const kind = PlacedImage.getKind(picture.sprite, stage.getPress(picture));
  const isLeaving = picture.change.kind === "fading";
  if (known !== undefined && (isLeaving || known.kind === kind)) return known;
  return new PlacedImage(kind, (pressed) => stage.getPress(pressed)?.());
};

/**
 * A board of `<img>` elements in `root`, which keeps the shape of the scene. The images stay from
 * one scene to the next, and only those whose sprite changed are touched. A picture that can be
 * pressed and has a name is a button, which keys reach too.
 */
export const createElementBoard = (root: HTMLElement): Board => {
  const stage = new BoardStage();
  let images = new Map<number, PlacedImage>();
  root.replaceChildren();
  root.style.position = "relative";

  const getUrl = createPictureFiller(() => {
    for (const placed of images.values()) {
      if (placed.picture !== null) placed.load(placed.picture.sprite, getUrl);
    }
  });

  /** Takes a picture that has faded away off the board. */
  const drop = (number: number): void => {
    images.get(number)?.image.remove();
    images.delete(number);
    stage.drop(number);
  };

  return {
    draw(scene) {
      shapeBoard(root, scene);
      const { size } = scene;
      const shape = { size, cellPixels: root.clientWidth / size.width };
      const placed = stage
        .show(scene)
        .map(
          (picture) => [picture, getPlaced(images.get(picture.number), picture, stage)] as const,
        );
      images = new Map(placed.map(([{ number }, image]) => [number, image]));
      showImages(root, [...images.values()]);
      for (const [picture, shown] of placed) {
        if (shown.picture === picture) continue;
        shown.load(picture.sprite, getUrl);
        const motion = shown.place(picture, shape);
        if (picture.change.kind !== "fading") continue;
        motion?.addEventListener("finish", () => {
          drop(picture.number);
        });
      }
    },
  };
};
