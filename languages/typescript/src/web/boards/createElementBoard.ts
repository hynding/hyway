import type { GridSize } from "../../core/index.js";
import type { Board } from "./Board.js";
import type { BoardSprite } from "./BoardSprite.js";

const PERCENT = 100;

/** An image on the board, and the sprite and board size it was last placed for. */
interface PlacedImage {
  readonly image: HTMLImageElement;
  sprite: BoardSprite | null;
  size: GridSize | null;
}

const isPlacedFor = (placed: PlacedImage, sprite: BoardSprite, size: GridSize): boolean => {
  const { sprite: before, size: sizeBefore } = placed;
  return (
    before?.url === sprite.url &&
    before.at.x === sprite.at.x &&
    before.at.y === sprite.at.y &&
    before.turn === sprite.turn &&
    sizeBefore?.width === size.width &&
    sizeBefore.height === size.height
  );
};

const placeImage = (placed: PlacedImage, sprite: BoardSprite, size: GridSize): void => {
  const { image } = placed;
  if (placed.sprite?.url !== sprite.url) image.src = sprite.url;
  image.style.width = `${PERCENT / size.width}%`;
  image.style.height = `${PERCENT / size.height}%`;
  image.style.left = `${(PERCENT * sprite.at.x) / size.width}%`;
  image.style.top = `${(PERCENT * sprite.at.y) / size.height}%`;
  image.style.transform = sprite.turn === undefined ? "" : `rotate(${sprite.turn}deg)`;
  placed.sprite = sprite;
  placed.size = size;
};

const createPlacedImage = (): PlacedImage => {
  const image = document.createElement("img");
  image.alt = "";
  image.style.position = "absolute";
  return { image, sprite: null, size: null };
};

/**
 * A board of `<img>` elements in `root`, which keeps the shape of the scene. The images stay from
 * one scene to the next, and only those whose sprite changed are touched.
 */
export const createElementBoard = (root: HTMLElement): Board => {
  const images: PlacedImage[] = [];
  root.replaceChildren();
  root.style.position = "relative";
  return {
    draw({ size, sprites }) {
      root.style.aspectRatio = `${size.width} / ${size.height}`;
      for (const { image } of images.splice(sprites.length)) image.remove();
      sprites.forEach((sprite, index) => {
        const placed = images[index] ?? createPlacedImage();
        if (!isPlacedFor(placed, sprite, size)) placeImage(placed, sprite, size);
        if (index < images.length) return;
        images.push(placed);
        root.append(placed.image);
      });
    },
  };
};
