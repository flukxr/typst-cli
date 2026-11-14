import fs from "node:fs";
import { parseArgs } from "./lib/args.mjs";
import { createReleasePlan } from "./lib/release-plan.mjs";

const args = parseArgs(process.argv.slice(2));
const plan = createReleasePlan({
  typstVersion: args["typst-version"] ?? args.version,
  revision: args.revision,
  launcherTag: args["launcher-tag"]
});

console.log(JSON.stringify(plan));
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, [
    `matrix=${JSON.stringify(plan.matrix)}`,
    `package-count=${plan.packageCount}`,
    `package-version=${plan.packageVersion}`,
    ""
  ].join("\n"));
}
