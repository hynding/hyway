import type { DepthFirstRules } from "./DepthFirstRules.js";

/** A node on the way from the start, and the steps from it that are still to be tried. */
interface Place<Node, Step> {
  node: Node;
  untried: Iterator<Step>;
}

/**
 * Steps from the start to a goal, found by following each step as far as it leads before trying
 * the next, or null when there are none or the search has looked at `maxNodes` nodes. Empty when
 * the start is a goal, and not always the fewest.
 */
export const getDepthFirstSteps = <Node, Step>(
  start: Node,
  maxNodes: number,
  { getSteps, getNextNode, isGoal, getKey }: DepthFirstRules<Node, Step>,
): Step[] | null => {
  if (isGoal(start)) return [];
  const seen = new Set([JSON.stringify(getKey(start))]);
  const way: Place<Node, Step>[] = [{ node: start, untried: getSteps(start).values() }];
  const steps: Step[] = [];
  for (let place = way.at(-1); place !== undefined; place = way.at(-1)) {
    const tried = place.untried.next();
    if (tried.done === true) {
      way.pop();
      steps.pop();
      continue;
    }
    const node = getNextNode(place.node, tried.value);
    if (isGoal(node)) return [...steps, tried.value];
    const key = JSON.stringify(getKey(node));
    if (seen.has(key)) continue;
    if (seen.size >= maxNodes) return null;
    seen.add(key);
    steps.push(tried.value);
    way.push({ node, untried: getSteps(node).values() });
  }
  return null;
};
