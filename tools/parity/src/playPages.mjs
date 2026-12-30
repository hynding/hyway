import { PAGE_PLAYERS } from "./PAGE_PLAYERS.mjs";
import { comparePages } from "./comparePages.mjs";
import { makePlay } from "./makePlay.mjs";
import { randomly } from "./randomly.mjs";

const CENTRE = { x: 0.5, y: 0.5 };

/**
 * Makes the same plays on a game's two pages, up to `count`, and stops at the first one after
 * which they show something else. Gives that difference, if any, the views seen, and
 * the best score.
 */
export const playPages = async (game, pages, { count, random }) => {
  const { plays, wait } = PAGE_PLAYERS[game];
  const views = new Set();
  let best = 0;
  let play = "opening the page";
  for (let made = 0; made <= count; made += 1) {
    const { difference, view } = await comparePages(pages);
    if (difference !== null) return { difference: { play, made, ...difference }, views, best };
    views.add(view.board + view.picture);
    best = Math.max(best, view.score);
    play = randomly.item(random, plays);
    const share = play.isAnywhere ? { x: random(), y: random() } : CENTRE;
    await Promise.all(pages.map((page) => makePlay(page, play, { share, wait })));
  }
  return { difference: null, views, best };
};
