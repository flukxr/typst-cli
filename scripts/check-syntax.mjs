import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_ROOTS = ["scripts", "packages", "test"];
const SCRIPT_EXTENSIONS = new Set([".mjs", ".cjs", ".js"]);

async function collectSources(directory) {
  const files = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    if (entry.name === "node_modules") continue;

    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await collectSources(entryPath)));
    else if (SCRIPT_EXTENSIONS.has(path.extname(entry.name))) files.push(entryPath);
  }
  return files;
}

async function checkSyntax(file) {
  try {
    await execFileAsync(process.execPath, ["--check", file]);
  } catch (error) {
    const details = error.stderr?.trim() || error.message;
    throw new Error(`${path.relative(ROOT, file)}\n${details}`);
  }
}

async function main() {
  const files = (
    await Promise.all(SOURCE_ROOTS.map(root => collectSources(path.join(ROOT, root))))
  ).flat().sort();

  for (const file of files) {
    await checkSyntax(file);
  }

  console.log(`Checked syntax of ${files.length} files.`);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
