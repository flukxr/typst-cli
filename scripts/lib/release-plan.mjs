import { normalizeVersion } from "./args.mjs";
import { supportedTargetsForVersion } from "./historical-targets.mjs";
import { packageVersion } from "./package-version.mjs";

export const RUNNERS = Object.freeze({
  "win32-x64": "windows-latest",
  "win32-arm64": "windows-11-arm",
  "linux-x64": "ubuntu-latest",
  "linux-arm64": "ubuntu-24.04-arm",
  "darwin-x64": "macos-15-intel",
  "darwin-arm64": "macos-15"
});

export const LAUNCHER_TAGS = Object.freeze(["latest", "legacy", "next"]);

export function isPrerelease(version) {
  return version.includes("-");
}

/**
 * The single place that decides the npm version and dist-tag of a release.
 * Every later workflow step reads the package version from this plan instead
 * of rebuilding it, so build and publish cannot disagree on the separator.
 */
export function createReleasePlan({ typstVersion, revision = "0", launcherTag = "latest" }) {
  const version = normalizeVersion(typstVersion);
  if (version === "latest") throw new Error("A concrete Typst version is required");

  if (!LAUNCHER_TAGS.includes(launcherTag)) {
    throw new Error(`Unknown launcher dist-tag: ${launcherTag}`);
  }
  if (isPrerelease(version) && launcherTag !== "next") {
    throw new Error(
      `Typst ${version} is a prerelease and can only be published under the "next" dist-tag`
    );
  }
  if (!isPrerelease(version) && launcherTag === "next") {
    throw new Error(`The "next" dist-tag is reserved for Typst prereleases, not ${version}`);
  }

  const targets = supportedTargetsForVersion(version);
  const matrix = {
    include: targets.map(target => ({ target, runner: RUNNERS[target] }))
  };
  return {
    version,
    packageVersion: packageVersion(version, revision),
    launcherTag,
    targets,
    matrix,
    packageCount: targets.length + 1
  };
}
