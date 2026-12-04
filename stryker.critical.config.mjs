import { createHash } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

const policy = JSON.parse(
  readFileSync(new URL("./config/coverage-policy.json", import.meta.url), "utf8"),
);

const testFiles = {
  webhooks: ["tests/webhook-jobs.test.ts", "tests/webhooks/**/*.test.ts"],
  billing: [
    "tests/billing/**/*.test.ts",
    "tests/validation.test.ts",
    "tests/validation/**/*.test.ts",
  ],
  validation: [
    "tests/checkout-simulator.test.ts",
    "tests/validation.test.ts",
    "tests/validation/**/*.test.ts",
  ],
};

export const CRITICAL_MUTATION_DOMAINS = Object.keys(testFiles);

// In CI il report incrementale arriva dall'ultimo run di develop: si ritestano solo i
// mutanti di file o test cambiati. La campagna settimanale forza il run completo.
export function criticalMutationConfig(domainName, env = process.env) {
  const target = policy.targets.criticalDomains.domains[domainName];
  if (!target || !testFiles[domainName]) {
    throw new Error(`Dominio mutation non configurato: ${domainName}`);
  }
  const threshold = target.mutationScore ?? policy.targets.criticalDomains.mutationScore;
  return {
    $schema: "./node_modules/@stryker-mutator/core/schema/stryker-schema.json",
    testRunner: "vitest",
    vitest: { configFile: "vitest.config.ts" },
    mutate: target.mutationFiles ?? target.files,
    testFiles: testFiles[domainName],
    coverageAnalysis: "perTest",
    // I tipi vengono già controllati da `tsc --noEmit`: evitare il checker TS in Stryker
    // previene errori sui percorsi generati dentro la directory temporanea di mutazione.
    tsconfigFile: "tsconfig.stryker-not-required.json",
    concurrency: 4,
    incremental: env.CRITICAL_MUTATION_INCREMENTAL === "true",
    incrementalFile: `.stryker-incremental/${domainName}.json`,
    force: env.CRITICAL_MUTATION_FORCE === "true",
    reporters: ["clear-text", "progress", "json"],
    jsonReporter: { fileName: `.coverage/mutation/${domainName}.json` },
    thresholds: { high: 95, low: threshold, break: threshold },
    tempDirName: resolve(
      // macOS espone /var tramite /private/var: Vitest normalizza i percorsi dei test.
      realpathSync(tmpdir()),
      "cf-ready-mutation",
      createHash("sha256").update(process.cwd()).digest("hex").slice(0, 12),
      domainName,
    ),
    ignorePatterns: [".stryker-tmp/**", ".stryker-incremental/**"],
  };
}
