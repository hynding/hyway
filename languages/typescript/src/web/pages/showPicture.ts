import { getRequiredElement } from "../dom-helpers/getRequiredElement.js";

/** Shows a picture in the `<img>` of an id; one that is already there is not loaded again. */
export const showPicture = (id: string, url: string): void => {
  const image = getRequiredElement(id, window.HTMLImageElement);
  if (image.getAttribute("src") !== url) image.src = url;
};
