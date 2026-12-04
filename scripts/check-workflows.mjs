import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const version = readFileSync(new URL("../mise.toml", import.meta.url), "utf8").match(
  /^actionlint = "([\d.]+)"$/m,
)?.[1];

function versionAtLeast(actual, minimum) {
  const parse = (value) => value.split(".").map((part) => Number.parseInt(part, 10));
  const a = parse(actual);
  const m = parse(minimum);
  if (a.some(Number.isNaN) || m.some(Number.isNaN)) return false;
  for (let index = 0; index < Math.max(a.length, m.length); index += 1) {
    const diff = (a[index] ?? 0) - (m[index] ?? 0);
    if (diff !== 0) return diff > 0;
  }
  return true;
}

export function checkWorkflows(execute = spawnSync) {
  if (!version) throw new Error("Versione actionlint mancante in mise.toml.");
  const installed = execute("actionlint", ["-version"], { encoding: "utf8" });
  if (installed.error || installed.status !== 0) {
    throw new Error("actionlint non disponibile: esegui mise install actionlint.");
  }
  const actualVersion = installed.stdout.split(/\r?\n/, 1)[0].trim();
  if (!versionAtLeast(actualVersion, version)) {
    throw new Error(
      `Serve actionlint >= ${version} (trovata ${actualVersion}): esegui mise install actionlint.`,
    );
  }
  const result = execute("actionlint", ["-pyflakes=", ...process.argv.slice(2)], {
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = checkWorkflows();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
