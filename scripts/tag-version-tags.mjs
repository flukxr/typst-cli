import { appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { npmCommand, run } from "./lib/process.mjs";
import { latestRevisionPerVersion } from "./lib/version-tags.mjs";

const NPM_REGISTRY = "https://registry.npmjs.org";
const PACKAGE_NAME = "@flukxr/typst-cli";

/**
 * Backfill `typst-<version>` dist-tags: each tag points at the newest
 * published revision of that Typst version, so `npm i @flukxr/typst-cli@typst-0.15.1`
 * works without knowing the `-npm.N` suffix. The release workflow keeps the
 * tags moving on future releases; this script covers what is already out.
 * (npm rejects tags that are themselves valid SemVer, hence the prefix.)
 */
async function publishedVersions() {
  const packagePath = encodeURIComponent(PACKAGE_NAME);
  const response = await fetch(`${NPM_REGISTRY}/${packagePath}`, {
    headers: { Accept: "application/json" }
  });
  if (!response.ok) throw new Error(`npm registry returned HTTP ${response.status}`);
  const document = await response.json();
  return {
    versions: Object.keys(document.versions ?? {}),
    distTags: document["dist-tags"] ?? {}
  };
}

async function tagVersion(packageVersion, tag) {
  const { command, args } = npmCommand(["dist-tag", "add", `${PACKAGE_NAME}@${packageVersion}`, tag]);
  await run(command, args);
}

export async function main() {
  const { versions, distTags } = await publishedVersions();

  const plans = latestRevisionPerVersion(versions);
  const lines = [];
  let added = 0;
  let moved = 0;
  for (const { typstVersion, tag, packageVersion } of plans) {
    const current = distTags[tag];
    if (current === packageVersion) {
      lines.push(`- ${tag}: already at ${packageVersion}`);
      continue;
    }
    if (current !== undefined) {
      lines.push(`- ${tag}: moving ${current} -> ${packageVersion}`);
      moved += 1;
    } else {
      lines.push(`- ${tag}: adding ${packageVersion}`);
      added += 1;
    }
    await tagVersion(packageVersion, tag);
  }

  const summary = { package: PACKAGE_NAME, tagsToAdd: added, tagsToMove: moved, total: plans.length };
  console.log(JSON.stringify(summary, null, 2));
  for (const line of lines) console.log(line);

  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      ["## npm version dist-tags", "", `- Tags to add: \`${added}\``, `- Tags to move: \`${moved}\``, `- Typst versions tagged: \`${plans.length}\``, "", ...lines, ""].join("\n")
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.stack ?? error.message);
    process.exitCode = 1;
  });
}
