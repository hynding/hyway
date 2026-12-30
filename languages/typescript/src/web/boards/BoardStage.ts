import type { GridPoint, GridSize } from "../../core/index.js";
import type { BoardPicture } from "./BoardPicture.js";
import type { BoardScene } from "./BoardScene.js";
import type { BoardSprite } from "./BoardSprite.js";
import { findReachedShare } from "./findReachedShare.js";
import { findSpriteMotion } from "./findSpriteMotion.js";
import { getCellDistance } from "./getCellDistance.js";
import { getPictureBox } from "./getPictureBox.js";
import { isSameSprite } from "./isSameSprite.js";

type Pace = NonNullable<BoardScene["getSlideMs"]>;
type Change = BoardPicture["change"];
type Effects = Pick<BoardPicture, "isShaking" | "isGlowing">;
/** What the player may do to a picture. */
type Hands = Pick<BoardSprite, "press" | "swipe">;

const PLACED: Change = { kind: "placed" };
const NO_EFFECTS: Effects = { isShaking: false, isGlowing: false };
/** The motions that go on from one moment to the next. */
const LASTING: ReadonlySet<string> = new Set(["breathing", "freezing"]);

/** What a sprite is known by from scene to scene; null for one known by its place among the others. */
const getKey = (sprite: BoardSprite): string | number | null => {
  const { id, isPoppingIn, isDroppingIn, isFadingOut, url, at } = sprite;
  if (id !== undefined) return id;
  const isComingOrGoing = [isPoppingIn, isDroppingIn, isFadingOut].includes(true);
  return isComingOrGoing ? `${url} ${String(at.x)},${String(at.y)}` : null;
};

/** Finds each sprite of a scene the picture it had before, every picture at most once. */
const createFinder = (
  pictures: readonly BoardPicture[],
): ((sprite: BoardSprite) => BoardPicture | undefined) => {
  const known = new Map<string | number, BoardPicture>();
  const others: BoardPicture[] = [];
  for (const picture of pictures) {
    if (picture.change.kind === "fading") continue;
    const key = getKey(picture.sprite);
    if (key === null) others.push(picture);
    else known.set(key, picture);
  }
  let used = 0;
  return (sprite) => {
    const key = getKey(sprite);
    if (key === null) return others[used++];
    const picture = known.get(key);
    known.delete(key);
    return picture;
  };
};

const isSameSize = (one: GridSize, other: GridSize): boolean =>
  one.width === other.width && one.height === other.height;

/** How a picture comes from the cell it had to the one its sprite has now. */
const getMove = (before: BoardSprite, sprite: BoardSprite, pace: Pace | null): Change => {
  const cells = getCellDistance(before.at, sprite.at);
  if (pace === null || sprite.id === undefined || cells === 0) return PLACED;
  return { kind: "slid", from: before.at, ms: pace(cells) };
};

/** How a picture that is new to the board gets there. */
const getArrival = ({ isPoppingIn, isDroppingIn }: BoardSprite, pace: Pace | null): Change => {
  if (pace === null) return PLACED;
  if (isDroppingIn === true) return { kind: "dropped" };
  return isPoppingIn === true ? { kind: "popped" } : PLACED;
};

/** What a picture does once as its scene is shown; nothing where nothing moves. */
const getEffects = ({ isShaking, isGlowing }: BoardSprite, pace: Pace | null): Effects =>
  pace === null ? NO_EFFECTS : { isShaking: isShaking === true, isGlowing: isGlowing === true };

/** The milliseconds until the first picture that slides over `sprite` reaches it; 0 when none does. */
const getReachedMs = (shown: readonly BoardPicture[], { at }: BoardSprite): number => {
  const times = shown.flatMap(({ sprite, change }) => {
    if (change.kind !== "slid") return [];
    const share = findReachedShare({ from: change.from, to: sprite.at }, at);
    return share === null ? [] : [share * change.ms];
  });
  return times.length === 0 ? 0 : Math.min(...times);
};

const isCovering = ({ sprite }: BoardPicture, point: GridPoint): boolean => {
  const { x, y, width, height } = getPictureBox(sprite, sprite.at);
  return point.x >= x && point.x < x + width && point.y >= y && point.y < y + height;
};

/** The pictures shown, with those that fade away still lying on what they lay on before. */
const getMerged = (
  before: readonly BoardPicture[],
  shown: readonly BoardPicture[],
  fading: ReadonlyMap<number, BoardPicture>,
): BoardPicture[] => {
  const kept = new Set(shown.map(({ number }) => number));
  const onTop = new Map<number, BoardPicture[]>();
  const lowest: BoardPicture[] = [];
  let pile = lowest;
  for (const { number } of before) {
    const picture = fading.get(number);
    if (picture !== undefined) pile.push(picture);
    else if (kept.has(number)) onTop.set(number, (pile = []));
  }
  return [
    ...lowest,
    ...shown.flatMap((picture) => [picture, ...(onTop.get(picture.number) ?? [])]),
  ];
};

/**
 * Works out what each scene changes on a board: which pictures stay, slide, pop or drop in, fade
 * away or are new. It knows nothing of how a board shows them, so every board moves alike.
 */
export class BoardStage {
  private pictures: readonly BoardPicture[] = [];
  /** What the player may do to each picture, by its number, as the latest scene has it. */
  private hands: ReadonlyMap<number, Hands> = new Map();
  private size: GridSize | null = null;
  private moment: unknown = undefined;
  private made = 0;

  /**
   * The pictures on the board once `scene` is shown, back to front. One that is the same object
   * as before has not changed. Nothing moves when the board gets another size.
   */
  show({ size, sprites, getSlideMs = null, moment }: BoardScene): readonly BoardPicture[] {
    const isResized = this.size !== null && !isSameSize(this.size, size);
    const pace = isResized ? null : getSlideMs;
    const isShownAgain = moment !== undefined && moment === this.moment;
    this.moment = moment;
    const find = createFinder(this.pictures);
    const shown = sprites.map((sprite): BoardPicture => {
      const before = find(sprite);
      const effects = getEffects(sprite, isShownAgain ? null : pace);
      const motion = findSpriteMotion(sprite);
      if (before === undefined) {
        const change = getArrival(sprite, pace);
        return { number: this.made++, sprite, change, ...effects, motion };
      }
      const isMoved = !isShownAgain && motion !== null && !LASTING.has(motion.kind);
      const isStill = !isResized && !isMoved && !effects.isShaking && !effects.isGlowing;
      if (isStill && isSameSprite(before.sprite, sprite)) return before;
      const change = getMove(before.sprite, sprite, pace);
      return { number: before.number, sprite, change, ...effects, motion };
    });
    // A picture that stays the same object may still have another press than before.
    this.hands = new Map(shown.map(({ number }, index) => [number, sprites[index] ?? {}]));
    const fading = pace === null ? new Map<number, BoardPicture>() : this.getFading(shown);
    this.pictures = fading.size === 0 ? shown : getMerged(this.pictures, shown, fading);
    this.size = size;
    return this.pictures;
  }

  /** What a press of a picture does, or undefined for one that lets a press through. */
  getPress({ number }: BoardPicture): BoardSprite["press"] {
    return this.hands.get(number)?.press;
  }

  /** What a press at a point of the board does: that of the topmost picture there that has one. */
  findPressAt(point: GridPoint): BoardSprite["press"] {
    return this.getHandsAt(point).findLast(({ press }) => press !== undefined)?.press;
  }

  /** What a swipe from a point of the board does, as with a press. */
  findSwipeAt(point: GridPoint): BoardSprite["swipe"] {
    return this.getHandsAt(point).findLast(({ swipe }) => swipe !== undefined)?.swipe;
  }

  /** Takes a picture that has faded away off the board. */
  drop(number: number): void {
    this.pictures = this.pictures.filter((picture) => picture.number !== number);
  }

  /** What the player may do to the pictures that cover a point, back to front. */
  private getHandsAt(point: GridPoint): Hands[] {
    return this.pictures
      .filter((picture) => isCovering(picture, point))
      .map(({ number }) => this.hands.get(number) ?? {});
  }

  /** The pictures no longer shown that are fading away, or begin to, by their numbers. */
  private getFading(shown: readonly BoardPicture[]): Map<number, BoardPicture> {
    const kept = new Set(shown.map(({ number }) => number));
    const fading = new Map<number, BoardPicture>();
    for (const picture of this.pictures) {
      const { number, sprite, change } = picture;
      if (kept.has(number)) continue;
      if (change.kind === "fading") fading.set(number, picture);
      else if (sprite.isFadingOut === true) {
        const after = getReachedMs(shown, sprite);
        const leaving: Change = { kind: "fading", after };
        fading.set(number, { number, sprite, change: leaving, ...NO_EFFECTS, motion: null });
      }
    }
    return fading;
  }
}
