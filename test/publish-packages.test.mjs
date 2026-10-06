import assert from "node:assert/strict";
import test from "node:test";
import { packageNameFromTarball } from "../scripts/publish-packages.mjs";

test("derives the platform package name from a tarball", () => {
  assert.equal(
    packageNameFromTarball("flukxr-typst-cli-linux-x64-0.15.0-npm.0.tgz", "0.15.0-npm.0"),
    "@flukxr/typst-cli-linux-x64"
  );
  assert.equal(
    packageNameFromTarball("flukxr-typst-cli-darwin-arm64-0.16.0-rc.1.npm.0.tgz", "0.16.0-rc.1.npm.0"),
    "@flukxr/typst-cli-darwin-arm64"
  );
});

test("rejects tarballs from another package version", () => {
  assert.throws(
    () => packageNameFromTarball("flukxr-typst-cli-linux-x64-0.14.0-npm.0.tgz", "0.15.0-npm.0"),
    /does not belong to 0\.15\.0-npm\.0/
  );
});
