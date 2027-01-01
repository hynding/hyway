import assert from "assert";
import { Then, When } from "@cucumber/cucumber";
import type { ClusterLinkage } from "@/core/machine-learning/clustering/ClusterLinkage";
import { getClusterMerges } from "@/core/machine-learning/clustering/getClusterMerges";
import { getDensityClusters } from "@/core/machine-learning/clustering/getDensityClusters";
import { getKMeans } from "@/core/machine-learning/clustering/getKMeans";
import { getMergedClusters } from "@/core/machine-learning/clustering/getMergedClusters";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import {
  getNumbersText,
  getRoundedText,
  getRowsText,
  parseNumberOptions,
  parseRows,
} from "./parsing";
import { getResult } from "./world";

const LINKAGES: readonly ClusterLinkage[] = ["single", "complete", "average"];

const parseLinkage = (text: string): ClusterLinkage => {
  const linkage = LINKAGES.find((known) => known === text);
  if (linkage === undefined) throw new Error(`unknown linkage "${text}"`);
  return linkage;
};

const group = (world: LibraryWorld, method: string, text: string): void => {
  const samples = parseRows(text, ";");
  const options = parseNumberOptions(world.dataFormats.options);
  const { results } = world.algorithms;
  if (method === "density") {
    const { radius = 1, minSamples = 1 } = options;
    const clusters = getDensityClusters(samples, { radius, minSamples });
    results.set("clusters", clusters.map((cluster) => cluster ?? "none").join(","));
    return;
  }
  const { clusterCount = 1, ...rest } = options;
  const means = getKMeans(samples, { clusterCount, ...rest }, world.machineLearning.random);
  results.set("clusters", getNumbersText(means.clusters));
  results.set("centers", getRowsText(means.centers, ";"));
  results.set("cost", getRoundedText(means.cost));
};

When(
  "I group {string} by {string}",
  function (this: LibraryWorld, samples: string, method: string) {
    group(this, method, samples);
  },
);

Then("the clusters should be {string}", function (this: LibraryWorld, clusters: string) {
  assert.strictEqual(getResult(this.algorithms, "clusters"), clusters);
});

Then("the centers should be {string}", function (this: LibraryWorld, centers: string) {
  assert.strictEqual(getResult(this.algorithms, "centers"), centers);
});

Then("the clusters should cost {float}", function (this: LibraryWorld, cost: number) {
  assert.strictEqual(getResult(this.algorithms, "cost"), String(cost));
});

Then(
  "grouping {string} by {string} should fail with {string}",
  function (this: LibraryWorld, samples: string, method: string, message: string) {
    const action = (): void => {
      group(this, method, samples);
    };
    assert.strictEqual(getThrownMessage(action), message);
  },
);

When(
  "I merge the clusters of {string} by {string} linkage",
  function (this: LibraryWorld, samples: string, linkage: string) {
    this.algorithms.merges = getClusterMerges(parseRows(samples, ";"), parseLinkage(linkage));
  },
);

Then("the merges should be {string}", function (this: LibraryWorld, merges: string) {
  const texts = this.algorithms.merges.map(
    ({ first, second, distance, size }) => `${first}+${second} ${getRoundedText(distance)} ${size}`,
  );
  assert.strictEqual(texts.join("; "), merges);
});

When("I keep {int} clusters", function (this: LibraryWorld, clusterCount: number) {
  const clusters = getMergedClusters(this.algorithms.merges, clusterCount);
  this.algorithms.results.set("clusters", getNumbersText(clusters));
});

Then(
  "keeping {int} clusters should fail with {string}",
  function (this: LibraryWorld, clusterCount: number, message: string) {
    const action = (): number[] => getMergedClusters(this.algorithms.merges, clusterCount);
    assert.strictEqual(getThrownMessage(action), message);
  },
);
