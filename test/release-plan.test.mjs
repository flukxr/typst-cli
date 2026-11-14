import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createReleasePlan } from "../scripts/lib/release-plan.mjs";
import { packageVersion } from "../scripts/lib/package-version.mjs";

test("plans a stable release with the -npm. separator", () => {
  const plan = createReleasePlan({ typstVersion: "0.15.1", revision: "0" });
  assert.equal(plan.packageVersion, "0.15.1-npm.0");
  assert.equal(plan.launcherTag, "latest");
  assert.equal(plan.packageCount, plan.targets.length + 1);
});

test("plans prereleases with the same version the build scripts produce", () => {
  for (const typstVersion of ["0.16.0-rc.1", "0.13.0-rc1"]) {
    const plan = createReleasePlan({ typstVersion, revision: "2", launcherTag: "next" });
    assert.equal(plan.packageVersion, packageVersion(typstVersion, 2));
    assert.match(plan.packageVersion, /\.npm\.2$/);
  }
});

test("keeps prereleases off the latest and legacy dist-tags", () => {
  for (const launcherTag of ["latest", "legacy"]) {
    assert.throws(
      () => createReleasePlan({ typstVersion: "0.16.0-rc.1", launcherTag }),
      /prerelease and can only be published under the "next" dist-tag/
    );
  }
});

test("reserves the next dist-tag for prereleases", () => {
  assert.throws(
    () => createReleasePlan({ typstVersion: "0.15.1", launcherTag: "next" }),
    /reserved for Typst prereleases/
  );
});

test("rejects unknown dist-tags and missing versions", () => {
  assert.throws(
    () => createReleasePlan({ typstVersion: "0.15.1", launcherTag: "beta" }),
    /Unknown launcher dist-tag/
  );
  assert.throws(() => createReleasePlan({ typstVersion: "latest" }), /concrete Typst version/);
});

test("release workflow reads the package version from the plan only", () => {
  const workflow = readFileSync(
    new URL("../.github/workflows/release.yml", import.meta.url),
    "utf8"
  );
  // A hand-built version reintroduces the stable/prerelease separator mismatch.
  assert.doesNotMatch(workflow, /typst_version \}\}[-.]npm\./);
  assert.match(workflow, /PACKAGE_VERSION: \$\{\{ needs\.plan\.outputs\.package-version \}\}/);
});
