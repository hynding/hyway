import { setWorldConstructor, World } from "@cucumber/cucumber";
import type { JSDOM } from "jsdom";
import type { Animation } from "@/core/animation/Animation";
import type { MarkdownDocument } from "@/core/data-formats/markdown/MarkdownDocument";
import type { DirectAcyclicGraph } from "@/core/data-structures/graphs/DirectAcyclicGraph";
import type { Coordinate } from "@/core/math/geometry/Coordinate";
import type { Direction } from "@/core/math/geometry/Direction";
import type { Circle } from "@/core/math/geometry/shapes/Circle";
import type { Polygon } from "@/core/math/geometry/shapes/Polygon";
import type { Board } from "@/web/boards/Board";
import type { BoardScene } from "@/web/boards/BoardScene";
import type { Canvas } from "@/web/dom-helpers/canvas/Canvas";
import type { ElementFactoryType } from "@/web/dom-helpers/ElementFactoryType";
import type { Canvas2dRenderer } from "@/web/renderers/Canvas2dRenderer";
import type { Iteration } from "@/web/components/directives/Iteration";
import type { NodeChild } from "@/web/renderers/NodeChild";
import type { HywayCommandResult } from "@/node/hyway/HywayCommandResult";
import { type AlgorithmsState, getAlgorithmsState } from "./algorithms/world";
import type { DataFormatsState } from "./data-formats/world";
import { getHywayState, type HywayState } from "./hyway/world";
import { getMachineLearningState, type MachineLearningState } from "./machine-learning/world";

/** A float table row: the values to combine and the expected answer. */
export interface ValueRow {
  values: number[];
  answer: number;
}

/** A node in the graph scenarios. */
export interface GraphNode {
  id: string;
  value: string;
}

/** The game the page scenarios play. */
export interface CountingGame {
  status: "ready" | "playing" | "paused";
  count: number;
}

/** Scenario state for the library suite. Steps keep what they produce here and nothing else. */
export class LibraryWorld extends World {
  /** Text a When step produced, for a Then step to compare. */
  text = "";
  valueRows: ValueRow[] = [];
  results: number[] = [];
  numbers: number[] = [];
  mathendEquation: (value: number) => number = (value) => value;
  emptyValue = 0;
  matchCount = 0;
  groups: unknown[][] = [];
  matrix: string[][] = [];
  indices: number[][] = [];
  line: (number | null)[] = [];
  randoms: (() => number)[] = [];
  direction: Direction = "up";
  queue: Direction[] = [];
  items: string[] = [];
  animation: Animation | undefined;
  fixedSteps: { steps: number; carriedMs: number } | undefined;
  graph: DirectAcyclicGraph<GraphNode, "id"> | undefined;
  /** Where each step of each node leads: a row per node, a column per step. */
  nextNodes: number[][] = [];
  dom: JSDOM | undefined;
  template: NodeChild[] | undefined;
  container: Element | undefined;
  /** The component element a scenario added to the page. */
  element: HTMLElement | undefined;
  /** Template files the scenario's fetch serves, by path. */
  files = new Map<string, string>();
  iteration: Iteration | undefined;
  /** Every call and style change the scenario's canvases made, in order. */
  drawing: string[] = [];
  /** Animation frame callbacks waiting to run. */
  frames: FrameRequestCallback[] = [];
  /** The timestamps a renderer's step ran at. */
  stepTimes: number[] = [];
  /** The timers the scenario's page set, in order; one that has run or was cleared is not due. */
  timers: { run: () => void; delay: number; isDue: boolean }[] = [];
  board: Board | undefined;
  /** What the scenario's page last had its board show. */
  scene: BoardScene | undefined;
  /** The animations the scenario's scenes started, in order; `isNew` for those of the latest one. */
  motions: {
    text: string;
    keyframes: Readonly<Record<string, readonly string[]>>;
    timing: KeyframeAnimationOptions;
    events: EventTarget;
    isCancelled: boolean;
    isNew: boolean;
  }[] = [];
  /** The images the scenario's page made, in order. */
  pictures: HTMLImageElement[] = [];
  /** The pictures that have not arrived yet, by URL. */
  loadingPictures = new Set<string>();
  canvas: Canvas | undefined;
  renderer: Canvas2dRenderer | undefined;
  graphics: (Circle | Polygon)[] = [];
  coordinate: Coordinate | undefined;
  factory: ElementFactoryType | undefined;
  /** The event types a factory's listener heard, in order. */
  heard: string[] = [];
  /** Removes the listeners a scenario added to its page. */
  stopListening: (() => void) | undefined;
  /** The folder a node scenario writes files in. */
  folder: string | undefined;
  /** The data format scenarios' options and outcome. */
  dataFormats: DataFormatsState = { options: [], outcome: null };
  /** The Markdown document a scenario parsed. */
  markdown: MarkdownDocument | undefined;
  /** The hyway files a scenario writes code from. */
  hyway: HywayState = getHywayState();
  /** What the hyway command a scenario ran said. */
  hywayCommand: HywayCommandResult | undefined;
  /** The sampling and machine learning scenarios' random, data and models. */
  machineLearning: MachineLearningState = getMachineLearningState();
  /** What the algorithm scenarios give, and what their algorithms gave back. */
  algorithms: AlgorithmsState = getAlgorithmsState();
  /** What an attempted action returned, or the error it threw. */
  result: unknown;
  error: unknown;
  context: unknown;
}

setWorldConstructor(LibraryWorld);

/** `value`, or a TypeError saying that `what` is missing from the scenario. */
export const getPresent = <T>(value: T | undefined, what: string): T => {
  if (value === undefined) throw new TypeError(`${what} is missing`);
  return value;
};
