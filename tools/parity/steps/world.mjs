import {
  After,
  AfterAll,
  BeforeAll,
  setDefaultTimeout,
  setWorldConstructor,
} from "@cucumber/cucumber";
import { chromium } from "playwright";
import { GAMES_URL } from "../src/GAMES_URL.mjs";
import { serveFolder } from "../src/serveFolder.mjs";

const TIMEOUT = 60_000;

setDefaultTimeout(TIMEOUT);

/** What the scenarios of one process share: a server of the games, and a browser. */
const shared = { server: null, browser: null };

class ParityWorld {
  opened = [];

  get browser() {
    return shared.browser;
  }

  getAddress(path) {
    return `http://localhost:${shared.server.address().port}/${path}`;
  }
}

setWorldConstructor(ParityWorld);

BeforeAll(async () => {
  shared.server = await serveFolder(GAMES_URL);
  shared.browser = await chromium.launch();
});

After(async function () {
  await Promise.all(this.opened.map(({ page }) => page.context().close()));
});

AfterAll(async () => {
  await shared.browser.close();
  shared.server.close();
});
