import type { Lab } from "../lab/Lab.ts";
import { bagLab } from "./bag/bagLab.ts";
import { basketLab } from "./baskets/basketLab.ts";
import { blockLab } from "./blocks/blockLab.ts";
import { classLab } from "./classes/classLab.ts";
import { coinLab } from "./coin/coinLab.ts";
import { colourLab } from "./colours/colourLab.ts";
import { curveLab } from "./curves/curveLab.ts";
import { drawLab } from "./draws/drawLab.ts";
import { gameLab } from "./games/gameLab.ts";
import { groupLab } from "./groups/groupLab.ts";
import { hiddenLab } from "./hidden/hiddenLab.ts";
import { landscapeLab } from "./landscape/landscapeLab.ts";
import { partLab } from "./parts/partLab.ts";
import { pathLab } from "./paths/pathLab.ts";
import { pictureLab } from "./picture/pictureLab.ts";
import { ruleLab } from "./rules/ruleLab.ts";
import { sortLab } from "./sorting/sortLab.ts";
import { tourLab } from "./tours/tourLab.ts";
import { trackLab } from "./track/trackLab.ts";
import { worldLab } from "./world/worldLab.ts";

/** Every lab, in the order it is listed. */
export const LABS: readonly Lab[] = [
  pathLab,
  gameLab,
  landscapeLab,
  tourLab,
  classLab,
  curveLab,
  groupLab,
  partLab,
  basketLab,
  worldLab,
  coinLab,
  hiddenLab,
  trackLab,
  pictureLab,
  drawLab,
  ruleLab,
  colourLab,
  blockLab,
  sortLab,
  bagLab,
];
