import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import { getRequiredElement } from "@/web/dom-helpers/getRequiredElement";
import type { GamePage } from "@/web/pages/GamePage";
import type { PageSettings } from "@/web/pages/PageSettings";
import type { SettingsForm } from "@/web/pages/SettingsForm";
import { startGamePage } from "@/web/pages/startGamePage";
import { keepTimers } from "./keepTimers";
import { getPresent, type LibraryWorld } from "./world";

const PAGE_URL = "https://game.example/play";
const SIDES = ["left", "right"] as const;
const MOST_CARDS = 9;

/** What the settings of a card game say, in one line. */
const formatSettings = (form: SettingsForm): string => {
  const cards = form.getNumber("cards");
  if (cards > MOST_CARDS) throw new RangeError(`there are only ${String(MOST_CARDS)} cards`);
  const lives = form.findNumber("lives");
  const ticked = form.getTicked("sides", SIDES);
  const sides = ticked.length === 0 ? "nowhere" : ticked.join(" and ");
  const blast = form.isTicked("isBlasting") ? `, blast ${String(form.getNumber("blast"))}` : "";
  return `${String(cards)} cards, ${String(lives ?? "no")} lives, from ${sides}${blast}`;
};

const getCardPage = (address: Pick<PageSettings, "isInAddress">): GamePage<string> => {
  let game = "the game at first";
  return {
    getSnapshot: () => game,
    getScene: () => ({ size: { width: 1, height: 1 }, sprites: [] }),
    getTexts: (played) => ({ game: played }),
    getPictures: () => ({}),
    buttons: {},
    settings: {
      apply: (form) => {
        game = formatSettings(form);
      },
      rows: {
        isBlasting: (form) => ({ label: `Blast ${String(form.getNumber("cards"))} cards` }),
        blast: (form) => ({ isShown: form.isTicked("isBlasting"), max: form.getNumber("cards") }),
      },
      ...address,
    },
    keys: [{ code: "Space", press: () => undefined }],
    onDirection: (direction) => {
      game = `went ${direction}`;
    },
  };
};

/** The number of a setting. */
const getNumberField = (name: string): HTMLInputElement => {
  const field = document.querySelector<HTMLInputElement>(`[name="${name}"][type="number"]`);
  return getPresent(field ?? undefined, `the number "${name}"`);
};

/** The box of a setting that stands for `value`, or for yes when that is empty. */
const getBox = (name: string, value: string): HTMLInputElement => {
  const boxes = [...document.querySelectorAll<HTMLInputElement>(`[name="${name}"]`)];
  const box = boxes.find(
    (input) => input.type === "checkbox" && (input.getAttribute("value") ?? "") === value,
  );
  return getPresent(box, `the box "${name}"`);
};

const startPage = (world: LibraryWorld, page: GamePage<string>, search: string): void => {
  const dom = getPresent(world.dom, "the HTML");
  dom.reconfigure({ url: `${PAGE_URL}${search}` });
  Object.assign(globalThis, { location: dom.window.location, history: dom.window.history });
  keepTimers(world);
  startGamePage(page, { draw: () => undefined });
};

Given("the page of a card game with settings", function (this: LibraryWorld) {
  startPage(this, getCardPage({}), "");
});

Given(
  "the page of a card game with settings at the address {string}",
  function (this: LibraryWorld, search: string) {
    startPage(this, getCardPage({ isInAddress: true }), search);
  },
);

When("I type {string} in the setting {string}", (typed: string, name: string) => {
  const field = getNumberField(name);
  field.value = typed;
  field.dispatchEvent(new window.Event("input", { bubbles: true }));
});

When("I tick {string} of the setting {string}", (value: string, name: string) => {
  getBox(name, value).click();
});

When("I press the key {string} in the setting {string}", (key: string, name: string) => {
  const event = new window.KeyboardEvent("keydown", { key, code: key, bubbles: true });
  getNumberField(name).dispatchEvent(event);
});

Then("the settings should be", (table: DataTable) => {
  const labels = [...document.querySelectorAll<HTMLLabelElement>("#settings label")];
  const rows = labels.map((row) => {
    const input = getPresent(row.querySelector("input") ?? undefined, "the field");
    const ticked = input.checked ? "ticked" : "";
    const off = input.disabled ? "off" : "";
    return {
      label: row.querySelector("span")?.textContent ?? "",
      holds: input.type === "checkbox" ? ticked : input.value,
      is: row.hidden !== false ? "hidden" : off,
    };
  });
  assert.deepStrictEqual(rows, table.hashes());
});

Then("the page's address should end in {string}", function (this: LibraryWorld, search: string) {
  assert.strictEqual(getPresent(this.dom, "the HTML").window.location.search, search);
});

Then("the settings should have the problem {string}", (problem: string) => {
  assert.strictEqual(getRequiredElement("settings-problem", HTMLElement).textContent, problem);
});
