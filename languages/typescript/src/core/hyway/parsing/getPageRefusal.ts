/** What says that a line of a page's blocks is none of those it may have. */
export const getPageRefusal = (line: string): RangeError =>
  new RangeError(`hyway cannot read "${line}" in a page`);
