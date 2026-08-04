const NPM_PACKAGE_VERSION = /^(\d+\.\d+\.\d+)-npm\.(\d+)$/;

export function splitPackageVersion(version) {
  const match = NPM_PACKAGE_VERSION.exec(version);
  if (!match) return null;
  return { typstVersion: match[1], revision: Number(match[2]) };
}

/**
 * Newest published revision per Typst version, sorted ascending by Typst
 * version (numeric order, so `0.10.0` sorts after `0.9.0`).
 */
export function latestRevisionPerVersion(publishedVersions) {
  const latest = new Map();
  for (const version of publishedVersions) {
    const parsed = splitPackageVersion(version);
    if (!parsed) continue;
    const previous = latest.get(parsed.typstVersion);
    if (previous === undefined || parsed.revision > previous.revision) {
      latest.set(parsed.typstVersion, parsed);
    }
  }
  return [...latest.entries()]
    .map(([typstVersion, parsed]) => ({
      typstVersion,
      tag: `typst-${typstVersion}`,
      packageVersion: `${parsed.typstVersion}-npm.${parsed.revision}`
    }))
    .sort((left, right) =>
      left.typstVersion.localeCompare(right.typstVersion, undefined, {
        numeric: true
      })
    );
}
