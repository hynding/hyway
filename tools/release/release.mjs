#!/usr/bin/env node
// Bumps every package in packages.json that changed since its last release tag.
// Writes manifests and lockfiles only; committing, tagging and publishing are left to the caller (CI).
// Outputs (also appended to $GITHUB_OUTPUT when set):
//   released  JSON array of { name, version, tag, bumped }
//   tags      space-separated tags to create
//   summary   "hyway 1.2.0, hyway-core 0.1.1"
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { createGitReader } from "./src/createGitReader.mjs";
import { ecosystems } from "./src/ecosystems/index.mjs";
import { getLatestTag } from "./src/getLatestTag.mjs";
import { getTagPrefix } from "./src/getTagPrefix.mjs";
import { planRelease } from "./src/planRelease.mjs";

const TOOL_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(TOOL_DIR, "../..");
const PACKAGES_FILE = join(TOOL_DIR, "packages.json");

const git = createGitReader(REPO_ROOT);
const readRepoFile = (path) => readFileSync(join(REPO_ROOT, path), "utf8");
const writeRepoFile = (path, text) => writeFileSync(join(REPO_ROOT, path), text);

function getEcosystem(pkg) {
  const ecosystem = ecosystems[pkg.ecosystem];
  if (!ecosystem)
    throw new TypeError(`Unknown ecosystem "${pkg.ecosystem}" for ${pkg.name} in packages.json`);
  return ecosystem;
}

function planPackage(pkg) {
  const ecosystem = getEcosystem(pkg);
  const current = ecosystem.readVersion(readRepoFile(posix.join(pkg.path, ecosystem.manifest)));
  const prefix = getTagPrefix(pkg.name);
  const maxMajor = pkg.maxMajor ?? null;
  const latestTag = getLatestTag({ tags: git.listTags(prefix), prefix, maxMajor });
  const messages =
    latestTag === null ? [] : git.getCommitMessagesSince(latestTag, pkg.paths ?? [pkg.path]);
  return planRelease({ name: pkg.name, current, latestTag, messages, maxMajor });
}

function writePackageVersion(pkg, version) {
  const ecosystem = getEcosystem(pkg);
  const manifestPath = posix.join(pkg.path, ecosystem.manifest);
  writeRepoFile(manifestPath, ecosystem.writeVersion(readRepoFile(manifestPath), version));
  for (const lockPath of git.listTrackedFiles(ecosystem.lockfile)) {
    const before = readRepoFile(lockPath);
    const after = ecosystem.updateLockfile(before, {
      name: pkg.name,
      lockDir: posix.dirname(lockPath),
      packageDir: pkg.path,
      version,
    });
    if (after !== before) writeRepoFile(lockPath, after);
  }
}

function writeOutputs(released) {
  const outputs = {
    released: JSON.stringify(released),
    tags: released.map((release) => release.tag).join(" "),
    summary: released.map((release) => `${release.name} ${release.version}`).join(", "),
  };
  const lines =
    Object.entries(outputs)
      .map(([key, value]) => `${key}=${value}`)
      .join("\n") + "\n";
  process.stdout.write(lines);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, lines);
}

const packages = JSON.parse(readFileSync(PACKAGES_FILE, "utf8"));
const released = [];
for (const pkg of packages) {
  const release = planPackage(pkg);
  if (release === null) continue;
  if (release.bumped) writePackageVersion(pkg, release.version);
  released.push(release);
}
writeOutputs(released);
