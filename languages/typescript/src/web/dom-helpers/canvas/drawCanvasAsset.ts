import { getRequiredItem } from "../../../core/data-structures/arrays/getRequiredItem.js";
import type { CanvasAsset } from "./CanvasAsset.js";

type AssetOf<T extends CanvasAsset["type"]> = Extract<CanvasAsset, { type: T }>;

const FULL_TURN = Math.PI * 2;

const drawCircle = (context: CanvasRenderingContext2D, asset: AssetOf<"circle">): void => {
  context.beginPath();
  context.arc(asset.x, asset.y, asset.radius, 0, FULL_TURN);
  context.fillStyle = asset.color;
  context.fill();
  context.closePath();
};

const drawRectangle = (context: CanvasRenderingContext2D, asset: AssetOf<"rectangle">): void => {
  context.fillStyle = asset.color;
  context.fillRect(asset.x, asset.y, asset.width, asset.height);
};

const drawLine = (context: CanvasRenderingContext2D, asset: AssetOf<"line">): void => {
  context.beginPath();
  context.moveTo(asset.x1, asset.y1);
  context.lineTo(asset.x2, asset.y2);
  context.strokeStyle = asset.color;
  context.lineWidth = asset.width;
  context.stroke();
  context.closePath();
};

/** Fills and outlines the polygon; throws a RangeError when it has no points. */
const drawPolygon = (context: CanvasRenderingContext2D, asset: AssetOf<"polygon">): void => {
  const start = getRequiredItem(asset.points, 0);
  context.beginPath();
  context.moveTo(start.x, start.y);
  asset.points.forEach((point) => {
    context.lineTo(point.x, point.y);
  });
  context.closePath();
  context.fillStyle = asset.color;
  context.fill();
  context.strokeStyle = asset.strokeColor;
  context.lineWidth = asset.strokeWidth;
  context.stroke();
};

const drawText = (context: CanvasRenderingContext2D, asset: AssetOf<"text">): void => {
  context.font = `${String(asset.size)}px ${asset.font}`;
  context.fillStyle = asset.color;
  context.fillText(asset.text, asset.x, asset.y);
};

/** Loads the image, then draws it; nothing shows until it has loaded. */
const drawImage = (context: CanvasRenderingContext2D, asset: AssetOf<"image">): void => {
  const image = new Image();
  image.onload = () => {
    context.drawImage(image, asset.x, asset.y, asset.width, asset.height);
  };
  image.src = asset.src;
};

/** Draws `asset` on `context` by its type. */
export const drawCanvasAsset = (context: CanvasRenderingContext2D, asset: CanvasAsset): void => {
  switch (asset.type) {
    case "circle":
      drawCircle(context, asset);
      return;
    case "rectangle":
      drawRectangle(context, asset);
      return;
    case "line":
      drawLine(context, asset);
      return;
    case "polygon":
      drawPolygon(context, asset);
      return;
    case "text":
      drawText(context, asset);
      return;
    case "image":
      drawImage(context, asset);
      return;
  }
};
