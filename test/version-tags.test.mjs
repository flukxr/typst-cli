import assert from "node:assert/strict";
import test from "node:test";

import {
  latestRevisionPerVersion,
  splitPackageVersion
} from "../scripts/lib/version-tags.mjs";

test("splits an npm packaging version into Typst version and revision", () => {
  assert.deepEqual(splitPackageVersion("0.15.1-npm.2"), {
    typstVersion: "0.15.1",
    revision: 2
  });
  assert.deepEqual(splitPackageVersion("0.1.0-npm.1"), {
    typstVersion: "0.1.0",
    revision: 1
  });
});

test("rejects non-launcher and prerelease packaging versions", () => {
  assert.equal(splitPackageVersion("0.15.1"), null);
  assert.equal(splitPackageVersion("0.16.0-rc.1.npm.0"), null);
  assert.equal(splitPackageVersion("not-a-version"), null);
});

test("keeps the highest revision for every published Typst version", () => {
  const published = [
    "0.1.0-npm.0",
    "0.1.0-npm.1",
    "0.15.0-npm.0",
    "0.15.0-npm.2",
    "0.15.1-npm.0",
    "0.16.0-rc.1.npm.0"
  ];
  assert.deepEqual(latestRevisionPerVersion(published), [
    { typstVersion: "0.1.0", tag: "typst-0.1.0", packageVersion: "0.1.0-npm.1" },
    { typstVersion: "0.15.0", tag: "typst-0.15.0", packageVersion: "0.15.0-npm.2" },
    { typstVersion: "0.15.1", tag: "typst-0.15.1", packageVersion: "0.15.1-npm.0" }
  ]);
});

test("sorts Typst versions numerically, not lexically", () => {
  const published = [
    "0.9.0-npm.1",
    "0.10.0-npm.1",
    "0.11.0-npm.1",
    "0.2.0-npm.1"
  ];
  assert.deepEqual(
    latestRevisionPerVersion(published).map((entry) => entry.typstVersion),
    ["0.2.0", "0.9.0", "0.10.0", "0.11.0"]
  );
  assert.deepEqual(
    latestRevisionPerVersion(published).map((entry) => entry.tag),
    ["typst-0.2.0", "typst-0.9.0", "typst-0.10.0", "typst-0.11.0"]
  );
});

test("returns an empty plan when nothing is published", () => {
  assert.deepEqual(latestRevisionPerVersion([]), []);
  assert.deepEqual(latestRevisionPerVersion(["0.15.1"]), []);
});
