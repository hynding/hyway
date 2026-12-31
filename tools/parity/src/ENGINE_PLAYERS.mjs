import { randomly } from "./randomly.mjs";

const { integer, item, isLikely } = randomly;

const DIRECTIONS = ["up", "down", "left", "right"];
const SIDES = ["top", "bottom", "left", "right"];
const ANSWERS = { hurdle: "jump", beam: "slide", drone: "shoot", brute: "kick" };

/** The way from the snake's head to the food, along the row first. */
const getWayToFood = ({ snake: [head], food }) => {
  if (food.x !== head.x) return food.x > head.x ? "right" : "left";
  return food.y > head.y ? "down" : "up";
};

/** What gets past an obstacle, once it is near enough for it. */
const findRunnerAnswer = ({ obstacles, playerBody, speed }) => {
  const near = obstacles.find(({ body, defeated }) => {
    const gap = body.x - playerBody.x;
    return !defeated && gap > -300 && gap < speed * 9;
  });
  return near === undefined ? null : ANSWERS[near.kind];
};

const getNeighbour = (random, { width, height }, { x, y }) =>
  isLikely(random, 0.5)
    ? { x: x + 1 < width ? x + 1 : x - 1, y }
    : { x, y: y + 1 < height ? y + 1 : y - 1 };

const getSides = (random) => {
  const sides = SIDES.filter(() => isLikely(random, 0.5));
  return sides.length === 0 ? ["top"] : sides;
};

/**
 * How each game is played on its engines: its Rust class, the options drawn for a game, what that
 * class takes after the seed, and the next action (an engine's method and its inputs) for a
 * snapshot. A player is good enough to get somewhere and careless enough to be refused and to lose.
 */
export const ENGINE_PLAYERS = {
  2048: {
    rustClass: "Game2048",
    getOptions: () => ({}),
    getRustInputs: () => [],
    getAction: (random, { status }) => {
      if (status === "won") return ["continueGame"];
      if (status === "lost" && isLikely(random, 0.3)) return ["restart"];
      return ["move", item(random, DIRECTIONS)];
    },
  },
  snake: {
    rustClass: "SnakeGame",
    getOptions: (random) => ({
      width: integer(random, 5, 20),
      height: integer(random, 5, 20),
      wrap: isLikely(random, 0.5),
    }),
    getRustInputs: ({ width, height, wrap }) => [width, height, wrap],
    getAction: (random, snapshot) => {
      if (snapshot.status === "lost" && isLikely(random, 0.3)) return ["restart"];
      if (isLikely(random, snapshot.status === "paused" ? 0.3 : 0.02)) return ["togglePause"];
      if (snapshot.food !== null && isLikely(random, 0.45)) {
        return ["setDirection", getWayToFood(snapshot)];
      }
      if (isLikely(random, 0.05)) return ["setDirection", item(random, DIRECTIONS)];
      return ["tick"];
    },
  },
  runner: {
    rustClass: "RunnerGame",
    getOptions: (random) => ({
      maxSpeed: integer(random, 15, 30),
      maxWaveSize: integer(random, 1, 3),
    }),
    getRustInputs: ({ maxSpeed, maxWaveSize }) => [maxSpeed, maxWaveSize],
    getAction: (random, snapshot) => {
      if (snapshot.status === "ready") return ["act", "jump"];
      if (snapshot.status === "lost" && isLikely(random, 0.05)) return ["restart"];
      if (isLikely(random, snapshot.status === "paused" ? 0.3 : 0.005)) return ["togglePause"];
      const answer = findRunnerAnswer(snapshot);
      return answer !== null && isLikely(random, 0.3) ? ["act", answer] : ["tick"];
    },
  },
  "match-tile-group": {
    rustClass: "MatchTileGroupGame",
    getOptions: (random) => {
      const boxMatches = isLikely(random, 0.6);
      return {
        width: integer(random, 5, 9),
        height: integer(random, 5, 9),
        matchSize: integer(random, 3, 4),
        tileKinds: integer(random, 3, 6),
        sides: getSides(random),
        moveLimit: isLikely(random, 0.3) ? null : integer(random, 5, 30),
        boxMatches,
        explodingBoxes: boxMatches && isLikely(random, 0.6),
        blastRadius: integer(random, 1, 2),
      };
    },
    getRustInputs: (options) => [
      options.width,
      options.height,
      options.matchSize,
      options.tileKinds,
      options.sides,
      options.moveLimit ?? undefined,
      options.boxMatches,
      options.explodingBoxes,
      options.blastRadius,
    ],
    getAction: (random, snapshot) => {
      if (snapshot.status === "over" && isLikely(random, 0.5)) return ["restart"];
      const { width, height } = snapshot;
      const one = { x: integer(random, 0, width - 1), y: integer(random, 0, height - 1) };
      return ["swap", { one, other: getNeighbour(random, snapshot, one) }];
    },
  },
  "ice-slide": {
    rustClass: "IceSlideGame",
    getOptions: () => ({}),
    getRustInputs: () => [],
    getAction: (random) => {
      if (isLikely(random, 0.02)) return ["newLevel"];
      if (isLikely(random, 0.02)) return ["restart"];
      if (isLikely(random, 0.25)) return ["hint"];
      return ["slide", item(random, DIRECTIONS)];
    },
  },
  "queue-sort": {
    rustClass: "QueueSortGame",
    getOptions: (random) => ({
      queueSize: integer(random, 2, 5),
      kinds: integer(random, 2, 7),
      emptyQueues: integer(random, 1, 3),
    }),
    getRustInputs: ({ queueSize, kinds, emptyQueues }) => [queueSize, kinds, emptyQueues],
    getAction: (random, { queues, status }) => {
      if (isLikely(random, status === "playing" ? 0.01 : 0.3)) return ["restart"];
      if (isLikely(random, 0.08)) return ["undo"];
      if (isLikely(random, 0.03)) return ["solution"];
      const last = queues.length - 1;
      if (isLikely(random, 0.5)) return ["selectQueue", integer(random, 0, last)];
      return ["pour", integer(random, 0, last), integer(random, 0, last)];
    },
  },
  shepherd: {
    rustClass: "ShepherdGame",
    getOptions: () => ({}),
    getRustInputs: () => [],
    getAction: (random, { status, critter }) => {
      if (status !== "playing") return ["restart"];
      const choice = isLikely(random, 0.7)
        ? critter.kind
        : item(random, ["left", "right", "stray"]);
      return ["sort", choice];
    },
  },
  "inner-circle": {
    rustClass: "InnerCircleGame",
    getOptions: (random) => {
      const startingBalls = integer(random, 0, 6);
      return { startingBalls, maxBalls: integer(random, startingBalls, 10) };
    },
    getRustInputs: ({ startingBalls, maxBalls }) => [startingBalls, maxBalls],
    getAction: (random, { status, spot }) => {
      if (status === "lost" && isLikely(random, 0.1)) return ["restart"];
      if (isLikely(random, status === "paused" ? 0.3 : 0.005)) return ["togglePause"];
      if (isLikely(random, 0.05)) return ["headTo", spot];
      if (isLikely(random, 0.01)) return ["headTo", { x: random() * 1000, y: random() * 1000 }];
      if (isLikely(random, 0.01)) return ["steer", { x: random() * 2 - 1, y: random() * 2 - 1 }];
      return ["tick"];
    },
  },
};
