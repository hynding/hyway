/** The point `share` of the way across and down an element, or null when it is not shown. */
const findPoint = async (page, { element }, share) => {
  const box = await page.locator(`#${element}`).boundingBox();
  if (box === null) return null;
  return { x: box.x + box.width * share.x, y: box.y + box.height * share.y };
};

/**
 * Presses a key, or clicks an element as a player would: whatever lies on top there gets the
 * click. An element that is not shown is let be. Then runs the page's clock for `wait` ms.
 */
export const makePlay = async (page, play, { share, wait }) => {
  if (play.key !== undefined) await page.keyboard.press(play.key);
  else {
    const point = await findPoint(page, play, share);
    if (point !== null) await page.mouse.click(point.x, point.y);
  }
  await page.clock.runFor(wait);
};
