/**
 * What a page shows: its words, its score (0 for a page with none), the pictures of its buttons and overlay, and its board (the
 * elements it is made of, whatever order their attributes were set in, and a canvas's picture).
 * Motions that end are brought to their end first.
 */
export const getPageView = (page) =>
  page.evaluate(() => {
    const { document } = globalThis;
    for (const motion of document.getAnimations()) {
      if (Number.isFinite(motion.effect.getComputedTiming().endTime)) motion.finish();
    }
    const board = document.querySelector("#board");
    const getMarkup = (element) => {
      const attributes = [...element.attributes].map(({ name, value }) => `${name}="${value}"`);
      return `<${[element.localName, ...attributes.sort()].join(" ")}>`;
    };
    return {
      words: document.body.innerText,
      score: Number(document.querySelector("#score")?.textContent ?? 0),
      icons: [...document.querySelectorAll("img[id]")]
        .map(({ id, src }) => `${id}: ${src}`)
        .join("\n"),
      board: [board, ...board.querySelectorAll("*")].map(getMarkup).join("\n"),
      picture: "toDataURL" in board ? board.toDataURL() : "",
    };
  });
