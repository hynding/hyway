import type { GridSize } from "../../core/index.js";
import type { BoardPicture } from "./BoardPicture.js";
import { getPictureBox } from "./getPictureBox.js";
import { getPictureMotions } from "./getPictureMotions.js";

const PERCENT = 100;

/** What an element board looks like on the page: its size in cells, and a cell's width in pixels. */
interface BoardShape {
  readonly size: GridSize;
  readonly cellPixels: number;
}

const createImage = (): HTMLImageElement => {
  const image = document.createElement("img");
  // A press goes through to the picture under it that can be pressed.
  image.style.pointerEvents = "none";
  return image;
};

/** A button that shows an image, which keys and screen readers reach. */
const createImageButton = (): HTMLInputElement => {
  const button = document.createElement("input");
  button.type = "image";
  return button;
};

/** An image on an element board, the picture it was last placed for and how it moves there. */
export class PlacedImage {
  readonly image: HTMLImageElement | HTMLInputElement;
  picture: BoardPicture | null = null;
  private motions: readonly Animation[] = [];

  private constructor(image: HTMLImageElement | HTMLInputElement) {
    this.image = image;
    image.style.position = "absolute";
  }

  /** Whether it is a button, for a picture that can be pressed. */
  get isButton(): boolean {
    return "type" in this.image;
  }

  static createPicture(): PlacedImage {
    return new PlacedImage(createImage());
  }

  /** An image that calls `onPress` with its picture. */
  static createButton(onPress: (picture: BoardPicture) => void): PlacedImage {
    const placed = new PlacedImage(createImageButton());
    placed.image.addEventListener("click", () => {
      if (placed.picture !== null) onPress(placed.picture);
    });
    return placed;
  }

  /** Shows what is at `url`; an image that is there already, or not known yet, is left alone. */
  load(url: string | null): void {
    if (url !== null && this.image.getAttribute("src") !== url) this.image.src = url;
  }

  /** Puts the image where `picture` is and starts what moves it there; the first motion is given. */
  place(picture: BoardPicture, shape: BoardShape): Animation | undefined {
    const { image } = this;
    const { sprite } = picture;
    const { size, cellPixels } = shape;
    for (const motion of this.motions) motion.cancel();
    const { x, y, width, height } = getPictureBox(sprite, sprite.at);
    image.alt = sprite.name ?? "";
    image.style.width = `${(PERCENT * width) / size.width}%`;
    image.style.height = `${(PERCENT * height) / size.height}%`;
    image.style.left = `${(PERCENT * x) / size.width}%`;
    image.style.top = `${(PERCENT * y) / size.height}%`;
    image.style.transform = sprite.turn === undefined ? "" : `rotate(${sprite.turn}deg)`;
    this.picture = picture;
    this.motions = getPictureMotions(picture, size, cellPixels).map(([keyframes, timing]) =>
      image.animate(keyframes, timing),
    );
    return this.motions[0];
  }
}
