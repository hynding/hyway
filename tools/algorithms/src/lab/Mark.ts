import type { Vector } from "hyway/core";
import type { Tone } from "./Tone.ts";

interface MarkLook {
  readonly tone: Tone;
  /** How strong the colour is, from 0 to 1. Default 1. */
  readonly strength?: number;
  /** What is said of the mark when it is pointed at. */
  readonly label?: string;
}

interface CellMark extends MarkLook {
  readonly kind: "cell";
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface DotMark extends MarkLook {
  readonly kind: "dot";
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

interface LineMark extends MarkLook {
  readonly kind: "line";
  readonly points: readonly Vector[];
  /** Default `thin`. */
  readonly stroke?: "thin" | "thick" | "dashed";
}

interface TextMark extends MarkLook {
  readonly kind: "text";
  readonly x: number;
  readonly y: number;
  readonly text: string;
  /** Which part of the text is at `x`. Default `middle`. */
  readonly anchor?: "start" | "middle" | "end";
  /** Default `normal`. */
  readonly size?: "small" | "normal" | "large";
}

/** A shape in a scene, in the scene's own units, its origin at the top left. */
export type Mark = CellMark | DotMark | LineMark | TextMark;
