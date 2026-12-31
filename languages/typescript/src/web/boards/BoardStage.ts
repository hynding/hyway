import type { GridPoint, GridSize } from "../../core/index.js";
import type { BoardPicture } from "./BoardPicture.js";
import type { BoardScene } from "./BoardScene.js";
import type { BoardSprite } from "./BoardSprite.js";
import { findReachedShare } from "./findReachedShare.js";
import { findSpriteMotion } from "./findSpriteMotion.js";
import { getCellDistance } from "./getCellDistance.js";
import { getPictureBox } from "./getPictureBox.js";
import { isLeavingPicture } from "./isLeavingPicture.js";
import { isSameMotion } from "./isSameMotion.js";
import { isSameSprite } from "./isSameSprite.js";

type Pace = NonNullable<BoardScene["getSlideMs"]>;
/** How a scene follows the one before it: whether of another size, or of the same moment. */
interface Showing {
  readonly pace: Pace | null;
  readonly isResized: boolean;
  readonly isShownAgain: boolean;
}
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
    if (isLeavingPicture(picture)) continue;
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

/** Whether a sprite moves by itself and comes to an end. */
const isEnding = (sprite: BoardSprite): boolean => {
  const motion = findSpriteMotion(sprite);
  return motion !== null && motion.kind !== "breathing";
};

/** Whether what a picture does begins anew, as it does in every moment but the one shown before. */
const isBeginning = ({
  isShaking,
  isGlowing,
  motion,
  isShownAgain,
}: Effects & Pick<BoardPicture, "motion"> & Pick<Showing, "isShownAgain">): boolean =>
  isShaking || isGlowing || (!isShownAgain && motion !== null && !LASTING.has(motion.kind));

const isAtSamePlace = (one: BoardSprite, other: BoardSprite): boolean =>
  one.at.x === other.at.x && one.at.y === other.at.y;

/**
 * The picture `before` as `sprite` has it a little later in the same moment. What it does goes on
 * from where it was: a figure that glows may walk on meanwhile.
 */
const getGoingOn = (before: BoardPicture, sprite: BoardSprite): BoardPicture => ({
  ...before,
  sprite,
  change: isAtSamePlace(before.sprite, sprite) ? before.change : PLACED,
  isShaking: before.isShaking && sprite.isShaking === true,
  isGlowing: before.isGlowing && sprite.isGlowing === true,
  motion: findSpriteMotion(sprite),
});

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

/** The pictures shown, with those that have yet to go still lying on what they lay on before. */
const getMerged = (
  before: readonly BoardPicture[],
  shown: readonly BoardPicture[],
  leaving: ReadonlyMap<number, BoardPicture>,
): BoardPicture[] => {
  const kept = new Set(shown.map(({ number }) => number));
  const onTop = new Map<number, BoardPicture[]>();
  const lowest: BoardPicture[] = [];
  let pile = lowest;
  for (const { number } of before) {
    const picture = leaving.get(number);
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
  private begun = 0;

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
    const drawn = sprites.filter(
      (sprite) => sprite.isOnce !== true || (!isShownAgain && isEnding(sprite)),
    );
    const shown = drawn.map((sprite) =>
      sprite.isOnce === true
        ? this.getNew(sprite, null)
        : this.getNext(find(sprite), sprite, { pace, isResized, isShownAgain }),
    );
    // A picture that stays the same object may still have another press than before.
    this.hands = new Map(
      drawn.map((sprite, index) => [
        shown[index]?.number ?? 0,
        sprite.isOnce === true ? {} : sprite,
      ]),
    );
    const leaving = isResized ? new Map<number, BoardPicture>() : this.getLeaving(shown, pace);
    this.pictures = leaving.size === 0 ? shown : getMerged(this.pictures, shown, leaving);
    this.size = size;
    return this.pictures;
  }

  /** A picture that is new to the board. */
  private getNew(sprite: BoardSprite, pace: Pace | null): BoardPicture {
    const change = getArrival(sprite, pace);
    const motion = findSpriteMotion(sprite);
    const effects = getEffects(sprite, pace);
    return { number: this.made++, beginning: this.begun++, sprite, change, ...effects, motion };
  }

  /** What a sprite makes of the picture it had before, if any. */
  private getNext(
    before: BoardPicture | undefined,
    sprite: BoardSprite,
    { pace, isResized, isShownAgain }: Showing,
  ): BoardPicture {
    if (before === undefined) return this.getNew(sprite, pace);
    const effects = getEffects(sprite, isShownAgain ? null : pace);
    const motion = findSpriteMotion(sprite);
    const isStill = !isResized && !isBeginning({ ...effects, motion, isShownAgain });
    if (isStill && isSameSprite(before.sprite, sprite)) return before;
    const change = getMove(before.sprite, sprite, pace);
    if (isStill && isShownAgain && change === PLACED && isSameMotion(before.sprite, sprite)) {
      return getGoingOn(before, sprite);
    }
    return { number: before.number, beginning: this.begun++, sprite, change, ...effects, motion };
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

  /** Takes a picture that has gone by itself off the board. */
  drop(number: number): void {
    this.pictures = this.pictures.filter((picture) => picture.number !== number);
  }

  /** What the player may do to the pictures that cover a point, back to front. */
  private getHandsAt(point: GridPoint): Hands[] {
    return this.pictures
      .filter((picture) => isCovering(picture, point))
      .map(({ number }) => this.hands.get(number) ?? {});
  }

  /**
   * The pictures no longer shown that have yet to go, by their numbers: those that came for one
   * moment, and those that fade away or, where anything moves, begin to.
   */
  private getLeaving(shown: readonly BoardPicture[], pace: Pace | null): Map<number, BoardPicture> {
    const kept = new Set(shown.map(({ number }) => number));
    const leaving = new Map<number, BoardPicture>();
    for (const picture of this.pictures) {
      const { number, sprite, change } = picture;
      if (kept.has(number)) continue;
      if (sprite.isOnce === true) leaving.set(number, picture);
      if (sprite.isOnce === true || pace === null) continue;
      if (change.kind === "fading") leaving.set(number, picture);
      else if (sprite.isFadingOut === true) {
        const fading: Change = { kind: "fading", after: getReachedMs(shown, sprite) };
        const gone = { ...picture, beginning: this.begun++, ...NO_EFFECTS, motion: null };
        leaving.set(number, { ...gone, change: fading });
      }
    }
    return leaving;
  }
}
