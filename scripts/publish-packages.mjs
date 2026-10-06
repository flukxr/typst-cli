import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { parseArgs } from "./lib/args.mjs";
import { npmCommand, run } from "./lib/process.mjs";

const execFileAsync = promisify(execFile);
const LAUNCHER_STEM = "flukxr-typst-cli";
const MAX_PUBLISH_ATTEMPTS = 5;

/**
 * `npm pack` names the `@flukxr/typst-cli-<target>` tarball
 * `flukxr-typst-cli-<target>-<version>.tgz`.
 */
export function packageNameFromTarball(filename, packageVersion) {
  const suffix = `-${packageVersion}.tgz`;
  if (!filename.endsWith(suffix)) {
    throw new Error(`${filename} does not belong to ${packageVersion}`);
  }
  return `@flukxr/${filename.slice(0, -suffix.length).replace(/^flukxr-/, "")}`;
}

async function packageVersionExists(packageName, packageVersion) {
  const { command, args } = npmCommand(["view", `${packageName}@${packageVersion}`, "version"]);
  try {
    await execFileAsync(command, args, { windowsHide: true });
    return true;
  } catch {
    return false;
  }
}

async function addDistTag(packageName, packageVersion, tag) {
  const { command, args } = npmCommand(["dist-tag", "add", `${packageName}@${packageVersion}`, tag]);
  await run(command, args);
}

async function publishIfMissing(packageName, tarball, packageVersion, tag) {
  if (await packageVersionExists(packageName, packageVersion)) {
    console.log(`${packageName}@${packageVersion} is already published; ensuring ${tag} dist-tag`);
    await addDistTag(packageName, packageVersion, tag);
    return;
  }

  for (let attempt = 1; attempt <= MAX_PUBLISH_ATTEMPTS; attempt += 1) {
    try {
      const { command, args } = npmCommand(["publish", tarball, "--access", "public", "--tag", tag]);
      await run(command, args);
      return;
    } catch {
      if (await packageVersionExists(packageName, packageVersion)) {
        console.log(`${packageName}@${packageVersion} became available after a concurrent publish; ensuring ${tag} dist-tag`);
        await addDistTag(packageName, packageVersion, tag);
        return;
      }

      if (attempt === MAX_PUBLISH_ATTEMPTS) {
        throw new Error(`Failed to publish ${packageName}@${packageVersion} after ${attempt} attempts`);
      }

      console.log(`Publish attempt ${attempt} failed; retrying after registry propagation`);
      await new Promise(resolve => setTimeout(resolve, attempt * 5 * 1000));
    }
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const directory = path.resolve(args.dir ?? "npm-packages");
  const packageVersion = args["package-version"];
  const tag = args.tag ?? "latest";
  const typstVersion = args["typst-version"];
  if (!packageVersion || !typstVersion) {
    throw new Error("Both --package-version and --typst-version are required");
  }

  const launcher = path.join(directory, `${LAUNCHER_STEM}-${packageVersion}.tgz`);
  try {
    await fs.access(launcher);
  } catch {
    throw new Error(`Launcher tarball not found: ${launcher}`);
  }

  const tarballs = (await fs.readdir(directory))
    .filter(name => name.endsWith(".tgz"))
    .sort();

  for (const filename of tarballs) {
    if (path.join(directory, filename) === launcher) continue;
    await publishIfMissing(
      packageNameFromTarball(filename, packageVersion),
      path.join(directory, filename),
      packageVersion,
      tag
    );
  }

  await publishIfMissing("@flukxr/typst-cli", launcher, packageVersion, tag);

  // The `typst-<version>` dist-tag always points at the newest launcher revision
  // for that compiler, so consumers can install without knowing the `-npm.N`
  // suffix: `npm i @flukxr/typst-cli@typst-0.15.1`. npm rejects tags that are
  // themselves valid SemVer, hence the prefix.
  await addDistTag("@flukxr/typst-cli", packageVersion, `typst-${typstVersion}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error.stack ?? error.message);
    process.exitCode = 1;
  });
}
