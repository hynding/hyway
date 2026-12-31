/** The point `share` of the way across and down an element, or null when it is not shown. */
const findPoint = async (page, { element }, share) => {
  const box = await page.locator(`#${element}`).boundingBox();
  if (box === null) return null;
  return { x: box.x + box.width * share.x, y: box.y + box.height * share.y };
};

/**
 * Presses keys one after another, holds some down together, fills in a setting and sends it, or
 * clicks an element as a player would: whatever lies on top there gets the click. An element that is
 * not shown is let be. Then runs the page's clock for `wait` ms, and lets go of what is held.
 */
export const makePlay = async (page, play, { share, wait }) => {
  const { held = [] } = play;
  for (const key of held) await page.keyboard.down(key);
  if (play.keys !== undefined) for (const key of play.keys) await page.keyboard.press(key);
  else if (play.setting !== undefined) {
    const field = page.locator(`#settings [name=${play.setting}]`);
    await field.fill(play.value);
    await field.press("Enter");
  } else if (play.element !== undefined) {
    const point = await findPoint(page, play, share);
    if (point !== null) await page.mouse.click(point.x, point.y);
  }
  await page.clock.runFor(wait);
  for (const key of held) await page.keyboard.up(key);
};
