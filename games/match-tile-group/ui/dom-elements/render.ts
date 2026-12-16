import { getRequiredItem } from "hyway/core";
import {
  BORDER_COLOUR,
  BURST_COLOUR,
  BURST_FILL,
  GLOW_COLOUR,
  SIDE_COLOURS,
  assetUrl,
  greyFilter,
  tileImage,
} from "../assets.ts";
import { HALF_CELL, outward } from "../layout.ts";
import type { ViewPoint } from "../layout.ts";
import type { Scene, SceneRenderer, Segment, TileSprite } from "../scene-types.ts";

const EDGE_OFFSET = 0.12;
const GLOW_BLUR = 0.4;
/** Line widths in cells, with a floor in pixels so they stay visible on small boards. */
const EDGE_WIDTH = 0.12;
const MIN_EDGE_PX = 3;
const BORDER_WIDTH = 0.07;
const BURST_WIDTH = 0.08;
const MIN_LINE_PX = 2;
const POPUP_FONT = 0.5;

/** Keeps `count` children of one kind in a layer, adding or removing elements as the count changes. */
function pooled<T extends HTMLElement>(layer: HTMLElement, count: number, create: () => T): T[] {
  while (layer.children.length < count) layer.append(create());
  while (layer.children.length > count) layer.lastElementChild?.remove();
  return [...layer.children] as T[];
}

function layer(parent: HTMLElement, className: string): HTMLElement {
  const el = document.createElement("div");
  el.className = className;
  parent.append(el);
  return el;
}

const div = () => document.createElement("div");

function tileElement(): HTMLImageElement {
  const img = document.createElement("img");
  img.className = "tile";
  img.alt = "";
  img.draggable = false;
  return img;
}

function placeSprite(img: HTMLImageElement, sprite: TileSprite, unit: number): void {
  const src = assetUrl(tileImage(sprite.tile));
  if (img.src !== src) img.src = src;
  const size = sprite.scale * unit;
  const filters = [
    sprite.grey > 0 ? greyFilter(sprite.grey) : "",
    sprite.glow > 0 ? `drop-shadow(0 0 ${GLOW_BLUR * sprite.glow * unit}px ${GLOW_COLOUR})` : "",
  ]
    .join(" ")
    .trim();
  const filter = filters === "" ? "none" : filters;
  img.style.cssText = `width:${size}px;height:${size}px;opacity:${sprite.alpha};filter:${filter};transform:translate(${sprite.x * unit - size / 2}px,${sprite.y * unit - size / 2}px) rotate(${sprite.rotation}rad)`;
}

/** Pixels per view unit and a line's thickness in pixels. */
interface LineScale {
  unit: number;
  thickness: number;
}

/** A line as a thin rotated box. */
function placeSegment(el: HTMLElement, s: Segment, { unit, thickness }: LineScale): void {
  const length = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) * unit;
  const angle = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
  el.style.cssText = `width:${length + thickness}px;height:${thickness}px;transform:translate(${s.x1 * unit - thickness / 2}px,${s.y1 * unit - thickness / 2}px) rotate(${angle}rad);transform-origin:${thickness / 2}px ${thickness / 2}px`;
}

function placeCellBox(el: HTMLElement, corner: ViewPoint, unit: number): void {
  el.style.cssText = `width:${unit}px;height:${unit}px;transform:translate(${corner.x * unit}px,${corner.y * unit}px)`;
}

/** The renderer's layers, back to front. */
interface Layers {
  board: HTMLElement;
  cells: HTMLElement;
  edges: HTMLElement;
  incoming: HTMLElement;
  tiles: HTMLElement;
  bursts: HTMLElement;
  borders: HTMLElement;
  marks: HTMLElement;
  popups: HTMLElement;
}

function createLayers(root: HTMLElement): Layers {
  return {
    board: layer(root, "board-panel"),
    cells: layer(root, "cells"),
    edges: layer(root, "edges"),
    incoming: layer(root, "incoming"),
    tiles: layer(root, "tiles"),
    bursts: layer(root, "bursts"),
    borders: layer(root, "borders"),
    marks: layer(root, "marks"),
    popups: layer(root, "popups"),
  };
}

function renderCells(cellLayer: HTMLElement, scene: Scene, unit: number): void {
  const { board } = scene;
  const cells = pooled(cellLayer, board.width * board.height, () => layer(cellLayer, "cell"));
  cells.forEach((cell, i) => {
    const corner = { x: board.x + (i % board.width), y: board.y + Math.floor(i / board.width) };
    placeCellBox(cell, corner, unit);
  });
}

function renderEdges(edgeLayer: HTMLElement, scene: Scene, unit: number): void {
  const thickness = Math.max(MIN_EDGE_PX, EDGE_WIDTH * unit);
  pooled(edgeLayer, scene.edges.length, div).forEach((el, i) => {
    const edge = getRequiredItem(scene.edges, i);
    const step = outward(edge.side);
    const [dx, dy] = [step.x * EDGE_OFFSET, step.y * EDGE_OFFSET];
    const shifted = { x1: edge.x1 + dx, y1: edge.y1 + dy, x2: edge.x2 + dx, y2: edge.y2 + dy };
    placeSegment(el, shifted, { unit, thickness });
    el.style.background = SIDE_COLOURS[edge.side];
  });
}

function renderMarks(markLayer: HTMLElement, scene: Scene, unit: number): void {
  const marks = [
    scene.cursor && { at: scene.cursor, className: "mark cursor" },
    scene.selected && { at: scene.selected, className: "mark selected" },
  ].filter((m) => m !== null);
  pooled(markLayer, marks.length, div).forEach((el, i) => {
    const { at, className } = getRequiredItem(marks, i);
    placeCellBox(el, { x: at.x - HALF_CELL, y: at.y - HALF_CELL }, unit);
    el.className = className;
  });
}

function renderBursts(burstLayer: HTMLElement, scene: Scene, unit: number): void {
  const border = Math.max(MIN_LINE_PX, BURST_WIDTH * unit);
  pooled(burstLayer, scene.bursts.length, div).forEach((el, i) => {
    const burst = getRequiredItem(scene.bursts, i);
    const size = 2 * burst.radius * unit;
    el.style.cssText = `width:${size}px;height:${size}px;opacity:${burst.alpha};border:${border}px solid ${BURST_COLOUR};background:${BURST_FILL};transform:translate(${burst.x * unit - size / 2}px,${burst.y * unit - size / 2}px)`;
  });
}

function renderPopups(popupLayer: HTMLElement, scene: Scene, unit: number): void {
  pooled(popupLayer, scene.popups.length, div).forEach((el, i) => {
    const popup = getRequiredItem(scene.popups, i);
    el.textContent = popup.text;
    el.style.cssText = `font-size:${POPUP_FONT * unit}px;opacity:${popup.alpha};transform:translate(-50%,-50%) translate(${popup.x * unit}px,${popup.y * unit}px);color:${GLOW_COLOUR}`;
  });
}

function renderSprites(spriteLayer: HTMLElement, sprites: TileSprite[], unit: number): void {
  pooled(spriteLayer, sprites.length, tileElement).forEach((img, i) => {
    placeSprite(img, getRequiredItem(sprites, i), unit);
  });
}

/** Draws each scene with absolutely positioned elements: images for tiles, boxes for cells and lines. */
export function createElementsRenderer(root: HTMLElement): SceneRenderer {
  const layers = createLayers(root);
  let cellKey = "";

  return {
    render(scene: Scene) {
      const unit = root.clientWidth / scene.size.columns;
      const { board } = scene;
      layers.board.style.cssText = `width:${board.width * unit}px;height:${board.height * unit}px;transform:translate(${board.x * unit}px,${board.y * unit}px)`;
      const key = `${board.width}x${board.height}@${unit}`;
      if (key !== cellKey) {
        cellKey = key;
        renderCells(layers.cells, scene, unit);
      }
      renderEdges(layers.edges, scene, unit);
      renderSprites(layers.incoming, scene.incoming, unit);
      renderSprites(layers.tiles, scene.tiles, unit);
      const thickness = Math.max(MIN_LINE_PX, BORDER_WIDTH * unit);
      pooled(layers.borders, scene.borders.length, div).forEach((el, i) => {
        placeSegment(el, getRequiredItem(scene.borders, i), { unit, thickness });
      });
      renderMarks(layers.marks, scene, unit);
      renderBursts(layers.bursts, scene, unit);
      renderPopups(layers.popups, scene, unit);
      layers.borders.style.setProperty("--border-colour", BORDER_COLOUR);
    },
  };
}
