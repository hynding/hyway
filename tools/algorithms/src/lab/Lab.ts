import type { Vector } from "hyway/core";
import type { LabRun } from "./LabRun.ts";
import type { LabSection } from "./LabSection.ts";
import type { LabSetting } from "./LabSetting.ts";
import type { LabValues } from "./LabValues.ts";

/** What pressing a lab's scene does. */
interface LabPressing {
  /** What a press does, said under the scene. */
  readonly hint: string;
  /** How far an arrow key moves the place to press. */
  readonly reach: number;
  /** The settings after a press at a place of the scene. */
  readonly getPressed: (values: LabValues, place: Vector) => LabValues;
}

/** A problem on a page, and the algorithms that can be let loose on it. */
export interface Lab {
  /** The name it has in an address. */
  readonly id: string;
  readonly title: string;
  readonly section: LabSection;
  /** In a sentence or two, what there is to see. */
  readonly summary: string;
  readonly size: { readonly width: number; readonly height: number };
  readonly settings: readonly LabSetting[];
  readonly pressing?: LabPressing;
  readonly getRun: (values: LabValues) => LabRun;
  /** The library functions at work, each by its path in the library's core, without its ending. */
  readonly getSources: (values: LabValues) => readonly string[];
}
