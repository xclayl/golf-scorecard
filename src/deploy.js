const { spawnSync } = require("node:child_process");
const path = require("node:path");

const projectRoot = __dirname;
const storageAccountName = "scorecardsidekick";
const subscriptionId = "ab21f726-3b6e-4801-86b5-44377fa884e4";

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: projectRoot,
    stdio: "inherit",
  });

  if (result.error) {
    console.error(`Unable to run ${command}: ${result.error.message}`);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run(process.platform === "win32" ? "npm.cmd" : "npm", [
  "run",
  "build",
  "--",
  "--base-href=/",
]);

run("az", [
  "storage",
  "blob",
  "upload-batch",
  "--source",
  path.join(projectRoot, "dist/mini-golf-scorecard/browser"),
  "--destination",
  "$web",
  "--account-name",
  storageAccountName,
  "--auth-mode",
  "login",
  "--subscription",
  subscriptionId,
  "--overwrite",
  "true",
  "--content-cache-control",
  "max-age=2592000",
  "--only-show-errors",
]);

run("az", [
  "storage",
  "blob",
  "upload",
  "--container-name",
  "$web",
  "--file",
  path.join(projectRoot, "dist/mini-golf-scorecard/browser/index.html"),
  "--name",
  "index.html",
  "--account-name",
  storageAccountName,
  "--auth-mode",
  "login",
  "--subscription",
  subscriptionId,
  "--overwrite",
  "true",
  "--content-cache-control",
  "no-cache",
  "--only-show-errors",
]);