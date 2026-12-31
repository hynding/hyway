import type { BoardPicture } from "./BoardPicture.js";
import type { BoardSprite } from "./BoardSprite.js";
import type { BoardView } from "./BoardView.js";
import { getPictureMotions } from "./getPictureMotions.js";
import { getPictureStyles } from "./getPictureStyles.js";

/** A picture with nothing on it, which shows the background of its image. */
const EMPTY_PICTURE = "data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22/%3E";

/** What an element board looks like on the page: the cells it shows, and a cell's width in pixels. */
interface BoardShape {
  readonly view: BoardView;
  readonly cellPixels: number;
}

/**
 * What an image is on the page: one to look at, which lets a press through to what lies under it,
 * one that hears a press too, or a button that keys and screen readers reach.
 */
type ImageKind = "picture" | "pressed" | "button";

const createImage = (): HTMLImageElement => document.createElement("img");

/** A button that shows an image. */
const createImageButton = (): HTMLInputElement => {
  const button = document.createElement("input");
  button.type = "image";
  return button;
};

/** An image on an element board, the picture it was last placed for and how it moves there. */
export class PlacedImage {
  readonly kind: ImageKind;
  readonly image: HTMLImageElement | HTMLInputElement;
  picture: BoardPicture | null = null;
  private motions: readonly Animation[] = [];
  private background = "";

  /** An image that calls `onPress` with its picture, unless it is one to look at. */
  constructor(kind: ImageKind, onPress: (picture: BoardPicture) => void) {
    this.kind = kind;
    this.image = kind === "button" ? createImageButton() : createImage();
    this.image.style.position = "absolute";
    // A drag that starts on a picture is the player's, not one of its file.
    this.image.draggable = false;
    if (kind === "picture") this.image.style.pointerEvents = "none";
    else {
      this.image.addEventListener("click", () => {
        if (this.picture !== null) onPress(this.picture);
      });
    }
  }

  /** What the image of a sprite is: a button only where a screen reader has a name for it. */
  static getKind({ name }: BoardSprite, press: BoardSprite["press"]): ImageKind {
    if (press === undefined) return "picture";
    return name === undefined ? "pressed" : "button";
  }

  /**
   * Shows the picture of a sprite, which is where `getUrl` says; one that is there already, or not
   * known yet, is left alone. One that does not show whole is the background of an empty image.
   */
  load(sprite: BoardSprite, getUrl: (sprite: BoardSprite) => string | null): void {
    const { frame, scrolledBy } = sprite;
    const url = getUrl(sprite);
    if (url === null) return;
    const isWhole = frame === undefined && scrolledBy === undefined;
    const [source, background] = isWhole ? [url, ""] : [EMPTY_PICTURE, `url("${url}")`];
    if (this.image.getAttribute("src") !== source) this.image.src = source;
    if (this.background === background) return;
    this.background = background;
    this.image.style.backgroundImage = background;
  }

  /**
   * Puts the image where `picture` is and starts what moves it there, or has it go on when it began
   * with the picture before. The first motion is given.
   */
  place(picture: BoardPicture, shape: BoardShape): Animation | undefined {
    const { image } = this;
    const { sprite } = picture;
    const { view, cellPixels } = shape;
    const isGoingOn = picture.beginning === this.picture?.beginning;
    const reachedMs = isGoingOn ? (this.motions[0]?.currentTime ?? null) : null;
    for (const motion of this.motions) motion.cancel();
    image.alt = sprite.name ?? "";
    Object.assign(image.style, getPictureStyles(sprite, view));
    this.picture = picture;
    this.motions = getPictureMotions(picture, view, cellPixels).map(([keyframes, timing]) => {
      const motion = image.animate(keyframes, timing);
      // What never ends goes by the time of the page, and does not start again with a scene.
      if (timing.iterations === Infinity) motion.startTime = 0;
      else if (reachedMs !== null) motion.currentTime = reachedMs;
      return motion;
    });
    return this.motions[0];
  }
}
