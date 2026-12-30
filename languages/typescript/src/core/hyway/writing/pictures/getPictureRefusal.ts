/** What says that a line of a picture is none hyway can draw. */
export const getPictureRefusal = (line: string): RangeError =>
  new RangeError(`hyway cannot draw "${line}"`);
