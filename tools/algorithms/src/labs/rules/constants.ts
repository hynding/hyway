import type { HornRule } from "hyway/core";
import type { LabSetting } from "../../lab/LabSetting.ts";

/** The facts by column: what can be seen of an animal, and what follows step by step. */
export const FACT_COLUMNS: readonly (readonly string[])[] = [
  [
    "has hair",
    "gives milk",
    "has feathers",
    "flies",
    "lays eggs",
    "eats meat",
    "has hoofs",
    "has black stripes",
    "has dark spots",
    "has a long neck",
    "swims",
  ],
  ["is a mammal", "is a bird"],
  ["is a carnivore", "is a hoofed animal"],
  ["is a tiger", "is a cheetah", "is a zebra", "is a giraffe", "is a penguin", "is an ostrich"],
];

export const RULES: readonly HornRule<string>[] = [
  { conditions: ["has hair"], conclusion: "is a mammal" },
  { conditions: ["gives milk"], conclusion: "is a mammal" },
  { conditions: ["has feathers"], conclusion: "is a bird" },
  { conditions: ["flies", "lays eggs"], conclusion: "is a bird" },
  { conditions: ["is a mammal", "eats meat"], conclusion: "is a carnivore" },
  { conditions: ["is a mammal", "has hoofs"], conclusion: "is a hoofed animal" },
  { conditions: ["is a carnivore", "has black stripes"], conclusion: "is a tiger" },
  { conditions: ["is a carnivore", "has dark spots"], conclusion: "is a cheetah" },
  { conditions: ["is a hoofed animal", "has black stripes"], conclusion: "is a zebra" },
  {
    conditions: ["is a hoofed animal", "has dark spots", "has a long neck"],
    conclusion: "is a giraffe",
  },
  { conditions: ["is a bird", "swims"], conclusion: "is a penguin" },
  { conditions: ["is a bird", "has a long neck"], conclusion: "is an ostrich" },
];

export const SCENE = { width: 800, height: 440 };
export const COLUMN_PITCH = 210;
export const LEFT = 10;
export const BOX = { width: 150, height: 28 };

/** The places of the facts known at first, among those that can be seen. */
const FIRST_KNOWN = "0 6 8 9";

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "choice",
    id: "goal",
    label: "Is it so that it …",
    start: "is a giraffe",
    choices: FACT_COLUMNS.slice(1)
      .flat()
      .map((fact) => [fact, fact]),
    isUsed: ({ method }) => method === "backward",
  },
  { kind: "drawn", id: "known", pattern: /^[\d ]*$/u, start: FIRST_KNOWN },
];
