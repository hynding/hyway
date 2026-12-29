import type { GridPoint, GridSize } from "../../core/index.js";
import type { Board } from "./Board.js";
import type { BoardPicture } from "./BoardPicture.js";
import { BoardStage } from "./BoardStage.js";
import { PICTURE_MOTION } from "./PICTURE_MOTION.js";

const PERCENT = 100;

/** An image on the board, the picture it was last placed for and how it moves there. */
interface PlacedImage {
  readonly image: HTMLImageElement;
  picture: BoardPicture | null;
  motion: Animation | null;
}

const getLeft = ({ x }: GridPoint, { width }: GridSize): string =>
  `${String((PERCENT * x) / width)}%`;

const getTop = ({ y }: GridPoint, { height }: GridSize): string =>
  `${String((PERCENT * y) / height)}%`;

const placeImage = (
  { image, picture }: PlacedImage,
  { sprite }: BoardPicture,
  size: GridSize,
): void => {
  if (picture?.sprite.url !== sprite.url) image.src = sprite.url;
  image.style.width = `${PERCENT / size.width}%`;
  image.style.height = `${PERCENT / size.height}%`;
  image.style.left = getLeft(sprite.at, size);
  image.style.top = getTop(sprite.at, size);
  image.style.transform = sprite.turn === undefined ? "" : `rotate(${sprite.turn}deg)`;
};

/** Starts what moves an image to where its picture is, or null for one that is there at once. */
const startMotion = (
  image: HTMLImageElement,
  { sprite, change }: BoardPicture,
  size: GridSize,
): Animation | null => {
  const { popMs, popScale, fadeMs, fadeScale } = PICTURE_MOTION;
  switch (change.kind) {
    case "placed":
      return null;
    case "popped":
      return image.animate({ scale: [String(popScale), "1"] }, { duration: popMs });
    case "slid": {
      const ends = [change.from, sprite.at];
      const left = ends.map((end) => getLeft(end, size));
      const top = ends.map((end) => getTop(end, size));
      return image.animate({ left, top }, { duration: change.ms });
    }
    case "fading":
      return image.animate(
        { opacity: ["1", "0"], scale: ["1", String(fadeScale)] },
        { duration: fadeMs, delay: change.after, fill: "forwards" },
      );
  }
};

const createPlacedImage = (): PlacedImage => {
  const image = document.createElement("img");
  image.alt = "";
  image.style.position = "absolute";
  return { image, picture: null, motion: null };
};

/** Puts images in the order they lie in; one already in its place is left alone. */
const orderImages = (root: HTMLElement, images: readonly HTMLImageElement[]): void => {
  let place = root.firstChild;
  for (const image of images) {
    if (image === place) place = place.nextSibling;
    else root.insertBefore(image, place);
  }
};

/**
 * A board of `<img>` elements in `root`, which keeps the shape of the scene. The images stay from
 * one scene to the next, and only those whose sprite changed are touched.
 */
export const createElementBoard = (root: HTMLElement): Board => {
  const stage = new BoardStage();
  let images = new Map<number, PlacedImage>();
  root.replaceChildren();
  root.style.position = "relative";

  /** Shows a picture that changed, and takes one that fades away off the board in the end. */
  const update = (placed: PlacedImage, picture: BoardPicture, size: GridSize): void => {
    placed.motion?.cancel();
    placeImage(placed, picture, size);
    placed.picture = picture;
    placed.motion = startMotion(placed.image, picture, size);
    if (picture.change.kind !== "fading") return;
    placed.motion?.addEventListener("finish", () => {
      placed.image.remove();
      images.delete(picture.number);
      stage.drop(picture.number);
    });
  };

  return {
    draw(scene) {
      const { size } = scene;
      root.style.aspectRatio = `${size.width} / ${size.height}`;
      const pictures = stage.show(scene);
      const before = images;
      images = new Map(
        pictures.map(({ number }) => [number, before.get(number) ?? createPlacedImage()]),
      );
      for (const [number, { image }] of before) if (!images.has(number)) image.remove();
      const placed = [...images.values()];
      orderImages(
        root,
        placed.map(({ image }) => image),
      );
      pictures.forEach((picture, index) => {
        const shown = placed[index];
        if (shown !== undefined && shown.picture !== picture) update(shown, picture, size);
      });
    },
  };
};
