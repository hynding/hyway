import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import { addChangelogSection } from "../src/addChangelogSection.mjs";
import { bumpVersion } from "../src/bumpVersion.mjs";
import { ecosystems } from "../src/ecosystems/index.mjs";
import { getBumpLevel } from "../src/getBumpLevel.mjs";
import { getChangelogSection } from "../src/getChangelogSection.mjs";
import { getCommitBumpLevel } from "../src/getCommitBumpLevel.mjs";
import { getLatestTag } from "../src/getLatestTag.mjs";
import { getTagPrefix } from "../src/getTagPrefix.mjs";
import { planRelease } from "../src/planRelease.mjs";

const NONE = "none";
const MESSAGE_SEPARATOR = "; ";
const TAG_SEPARATOR = ", ";
const PACKAGE_NAME = "hyway";

const fromNone = (value) => (value === NONE ? null : value);
const toNone = (value) => value ?? NONE;
const splitMessages = (text) => (text === "" ? [] : text.split(MESSAGE_SEPARATOR));

function capture(world, action) {
  try {
    world.result = action();
  } catch (error) {
    world.error = error;
  }
}

// Bump levels

When("the bump level of the commit message {string} is read", function (message) {
  this.level = getCommitBumpLevel(message);
});

When("the bump level of this commit message is read", function (message) {
  this.level = getCommitBumpLevel(message);
});

When("the bump level of the commits {string} is read", function (messages) {
  this.level = getBumpLevel(splitMessages(messages));
});

Then("the bump level should be {string}", function (expected) {
  assert.equal(toNone(this.level), expected);
});

// Versions

When("{string} gets a {string} bump", function (version, level) {
  capture(this, () => bumpVersion(version, level));
});

Then("the version should be {string}", function (expected) {
  assert.equal(this.error, undefined);
  assert.equal(this.result, expected);
});

Then("it should fail with {string}", function (message) {
  assert.ok(this.error, "expected an error");
  assert.equal(this.error.message, message);
});

// Planning

Given("the package {string} at version {string}", function (name, current) {
  this.pkg = { name, current };
});

Given("its latest release tag is {string}", function (tag) {
  this.pkg.latestTag = fromNone(tag);
});

Given("the commits since that tag are {string}", function (messages) {
  this.pkg.messages = splitMessages(messages);
});

Given("its maximum major version is {int}", function (maxMajor) {
  this.pkg.maxMajor = maxMajor;
});

When("its release is planned", function () {
  capture(this, () => planRelease(this.pkg));
  this.release = this.result;
});

Then("the planned release should be {string}", function (expected) {
  assert.equal(toNone(this.release?.tag), expected);
});

// Release tags

Given("the release tags {string}", function (tags) {
  this.tags = tags.split(TAG_SEPARATOR);
});

When("the latest tag under a maximum major version of {int} is picked", function (maxMajor) {
  this.latestTag = getLatestTag({ tags: this.tags, prefix: getTagPrefix(PACKAGE_NAME), maxMajor });
});

When("the latest tag is picked", function () {
  this.latestTag = getLatestTag({
    tags: this.tags,
    prefix: getTagPrefix(PACKAGE_NAME),
    maxMajor: null,
  });
});

Then("the latest tag should be {string}", function (expected) {
  assert.equal(toNone(this.latestTag), expected);
});

Then("the manifest should need rewriting", function () {
  assert.equal(this.release.bumped, true);
});

// Ecosystems

Given("the npm manifest", function (text) {
  this.ecosystem = ecosystems.npm;
  this.text = text;
});

Given("the Cargo manifest", function (text) {
  this.ecosystem = ecosystems.cargo;
  this.text = text;
});

Given("the package-lock in {string}", function (lockDir, text) {
  this.ecosystem = ecosystems.npm;
  this.lockDir = lockDir;
  this.text = text;
});

Given("the Cargo.lock", function (text) {
  this.ecosystem = ecosystems.cargo;
  this.lockDir = ".";
  this.text = text;
});

When("its version is set to {string}", function (version) {
  this.text = this.ecosystem.writeVersion(this.text, version);
});

When(
  "the lockfile is updated for {string} in {string} at version {string}",
  function (name, packageDir, version) {
    this.text = this.ecosystem.updateLockfile(this.text, {
      name,
      lockDir: this.lockDir,
      packageDir,
      version,
    });
  },
);

Then("the npm manifest's version should be {string}", function (expected) {
  assert.equal(ecosystems.npm.readVersion(this.text), expected);
});

Then("the npm manifest should still have {string} {string}", function (key, value) {
  assert.equal(JSON.parse(this.text)[key], value);
});

Then("the lock entry {string} should have version {string}", function (key, expected) {
  assert.equal(JSON.parse(this.text).packages[key].version, expected);
});

Then("the lock entry {string} should have no version", function (key) {
  assert.equal(JSON.parse(this.text).packages[key].version, undefined);
});

Then("the Cargo manifest's version should be {string}", function (expected) {
  assert.equal(ecosystems.cargo.readVersion(this.text), expected);
});

Then("the Cargo manifest should contain {string}", function (expected) {
  assert.ok(this.text.includes(expected), `expected the manifest to contain ${expected}`);
});

Then("the Cargo.lock should be", function (expected) {
  assert.equal(this.text, expected);
});

// Changelog

Given("the commit", function (message) {
  this.messages = [...(this.messages ?? []), message];
});

Given("the changelog", function (text) {
  this.changelog = text;
});

When("the changelog section of {string} on {string} is written", function (version, date) {
  this.section = getChangelogSection({ version, date, messages: this.messages ?? [] });
});

When("this section is added to it", function (section) {
  this.changelog = addChangelogSection(this.changelog, section);
});

Then("the changelog section should be", function (expected) {
  assert.equal(this.section, expected);
});

Then("the changelog should be", function (expected) {
  assert.equal(this.changelog.trimEnd(), expected);
});
