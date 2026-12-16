/** The canvas's 2D drawing context; throws a TypeError when the browser cannot give one. */
export const getCanvasContext = (canvas: HTMLCanvasElement): CanvasRenderingContext2D => {
  const context = canvas.getContext("2d");
  if (context === null) {
    throw new TypeError("The canvas has no 2D context");
  }
  return context;
};
