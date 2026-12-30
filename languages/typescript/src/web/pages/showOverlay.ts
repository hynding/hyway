import { getRequiredElement } from "../dom-helpers/getRequiredElement.js";
import { OVERLAY_IDS } from "./OVERLAY_IDS.js";
import type { PageOverlay } from "./PageOverlay.js";
import { showPicture } from "./showPicture.js";
import { showText } from "./showText.js";

/** Shows `value` in the element of an id with `show`, or hides the element where there is none. */
const showPart = (
  id: string,
  value: string | undefined,
  show: (id: string, value: string) => void,
): void => {
  const element = document.getElementById(id);
  if (element !== null) element.hidden = value === undefined;
  if (value !== undefined) show(id, value);
};

/** Shows what covers the board, or uncovers it for null. */
export const showOverlay = (overlay: PageOverlay | null): void => {
  getRequiredElement(OVERLAY_IDS.overlay, window.HTMLElement).hidden = overlay === null;
  if (overlay === null) return;
  showText(OVERLAY_IDS.text, overlay.text);
  showPart(OVERLAY_IDS.icon, overlay.url, showPicture);
  const guide = document.getElementById(OVERLAY_IDS.guide);
  if (guide !== null) guide.hidden = overlay.hasGuide !== true;
  showPart(OVERLAY_IDS.detail, overlay.detail, showText);
  showPart(OVERLAY_IDS.button, overlay.button?.label, showText);
};
