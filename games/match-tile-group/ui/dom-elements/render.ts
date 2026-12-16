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
import type { Scene, SceneRenderer, Segment, TileSprite } from "../scene.ts";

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
  while (layer.children.length > count) layer.lastElementChild!.remove();
  return [...layer.children] as T[];
}

function layer(parent: HTMLElement, className: string): HTMLElement {
  const el = document.createElement("div");
  el.className = className;
  parent.append(el);
  return el;
}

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
  ].join(" ");
  img.style.cssText = `width:${size}px;height:${size}px;opacity:${sprite.alpha};filter:${filters.trim() || "none"};transform:translate(${sprite.x * unit - size / 2}px,${sprite.y * unit - size / 2}px) rotate(${sprite.rotation}rad)`;
}

/** A line as a thin rotated box. */
function placeSegment(el: HTMLElement, s: Segment, unit: number, thickness: number): void {
  const length = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) * unit;
  const angle = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
  el.style.cssText = `width:${length + thickness}px;height:${thickness}px;transform:translate(${s.x1 * unit - thickness / 2}px,${s.y1 * unit - thickness / 2}px) rotate(${angle}rad);transform-origin:${thickness / 2}px ${thickness / 2}px`;
}

function placeCellBox(el: HTMLElement, x: number, y: number, unit: number): void {
  el.style.cssText = `width:${unit}px;height:${unit}px;transform:translate(${x * unit}px,${y * unit}px)`;
}

/** Draws each scene with absolutely positioned elements: images for tiles, boxes for cells and lines. */
export function createElementsRenderer(root: HTMLElement): SceneRenderer {
  const boardLayer = layer(root, "board-panel");
  const cellLayer = layer(root, "cells");
  const edgeLayer = layer(root, "edges");
  const incomingLayer = layer(root, "incoming");
  const tileLayer = layer(root, "tiles");
  const burstLayer = layer(root, "bursts");
  const borderLayer = layer(root, "borders");
  const markLayer = layer(root, "marks");
  const popupLayer = layer(root, "popups");
  let cellKey = "";

  return {
    render(scene: Scene) {
      const unit = root.clientWidth / scene.size.columns;
      const { board } = scene;
      boardLayer.style.cssText = `width:${board.width * unit}px;height:${board.height * unit}px;transform:translate(${board.x * unit}px,${board.y * unit}px)`;
      const key = `${board.width}x${board.height}@${unit}`;
      if (key !== cellKey) {
        cellKey = key;
        const cells = pooled(cellLayer, board.width * board.height, () => layer(cellLayer, "cell"));
        cells.forEach((cell, i) => {
          placeCellBox(
            cell,
            board.x + (i % board.width),
            board.y + Math.floor(i / board.width),
            unit,
          );
        });
      }

      const edgeThickness = Math.max(MIN_EDGE_PX, EDGE_WIDTH * unit);
      pooled(edgeLayer, scene.edges.length, () => document.createElement("div")).forEach(
        (el, i) => {
          const edge = scene.edges[i];
          const step = outward(edge.side);
          const [dx, dy] = [step.x * EDGE_OFFSET, step.y * EDGE_OFFSET];
          placeSegment(
            el,
            { x1: edge.x1 + dx, y1: edge.y1 + dy, x2: edge.x2 + dx, y2: edge.y2 + dy },
            unit,
            edgeThickness,
          );
          el.style.background = SIDE_COLOURS[edge.side];
        },
      );

      pooled(incomingLayer, scene.incoming.length, tileElement).forEach((img, i) => {
        placeSprite(img, scene.incoming[i], unit);
      });
      pooled(tileLayer, scene.tiles.length, tileElement).forEach((img, i) => {
        placeSprite(img, scene.tiles[i], unit);
      });

      const borderThickness = Math.max(MIN_LINE_PX, BORDER_WIDTH * unit);
      pooled(borderLayer, scene.borders.length, () => document.createElement("div")).forEach(
        (el, i) => {
          placeSegment(el, scene.borders[i], unit, borderThickness);
        },
      );

      const marks = [
        scene.cursor && { at: scene.cursor, className: "mark cursor" },
        scene.selected && { at: scene.selected, className: "mark selected" },
      ].filter((m) => m !== null);
      pooled(markLayer, marks.length, () => document.createElement("div")).forEach((el, i) => {
        placeCellBox(el, marks[i].at.x - HALF_CELL, marks[i].at.y - HALF_CELL, unit);
        el.className = marks[i].className;
      });

      pooled(burstLayer, scene.bursts.length, () => document.createElement("div")).forEach(
        (el, i) => {
          const burst = scene.bursts[i];
          const size = 2 * burst.radius * unit;
          el.style.cssText = `width:${size}px;height:${size}px;opacity:${burst.alpha};border:${Math.max(MIN_LINE_PX, BURST_WIDTH * unit)}px solid ${BURST_COLOUR};background:${BURST_FILL};transform:translate(${burst.x * unit - size / 2}px,${burst.y * unit - size / 2}px)`;
        },
      );

      pooled(popupLayer, scene.popups.length, () => document.createElement("div")).forEach(
        (el, i) => {
          const popup = scene.popups[i];
          el.textContent = popup.text;
          el.style.cssText = `font-size:${POPUP_FONT * unit}px;opacity:${popup.alpha};transform:translate(-50%,-50%) translate(${popup.x * unit}px,${popup.y * unit}px);color:${GLOW_COLOUR}`;
        },
      );
      borderLayer.style.setProperty("--border-colour", BORDER_COLOUR);
    },
  };
}
