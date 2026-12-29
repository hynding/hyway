/** The boards a game's page is written for: a folder each, and how a page there makes its board. */
export const PAGE_BOARDS = [
  {
    folder: "dom-elements",
    title: "DOM elements",
    tag: "div",
    element: "HTMLElement",
    create: "createElementBoard",
  },
  {
    folder: "dom-canvas",
    title: "Canvas",
    tag: "canvas",
    element: "HTMLCanvasElement",
    create: "createCanvasBoard",
  },
] as const;
