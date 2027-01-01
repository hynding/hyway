/** What the page says and shows, read by the words and roles that someone using it goes by. */

/** The text of one part of the page, by its id. */
export const readText = async (page, id) => (await page.locator(`#${id}`).innerText()).trim();

/** The drawing as it stands. */
export const readScene = (page) => page.locator("#scene").innerHTML();

/** The findings beside the drawing, by name. */
export const readFacts = async (page) => {
  const names = await page.locator("#facts dt").allInnerTexts();
  const values = await page.locator("#facts dd").allInnerTexts();
  return Object.fromEntries(names.map((name, index) => [name.trim(), values[index].trim()]));
};

/** The addresses of the library files that the page links to. */
export const readSources = (page) =>
  page.locator("#sources a").evaluateAll((links) => links.map(({ href }) => href));

/** The address of the page after its `#`. */
export const readAddress = (page) => new URL(page.url()).hash.slice(1);
