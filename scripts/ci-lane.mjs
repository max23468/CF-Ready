import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";

const operationalDocs = new Set([
  "AGENTS.md",
  "CLAUDE.md",
  "SECURITY.md",
  "docs/decisions.md",
  "docs/engineering/development.md",
  "docs/runbooks/operations.md",
  "docs/runbooks/security-maintenance.md",
]);

const dependencyFiles = new Set(["package.json", "package-lock.json", ".npmrc"]);
const mutationDomains = {
  billing: ["app/billing/", "tests/billing/", "tests/validation.test.ts", "tests/validation/"],
  validation: [
    "app/checkout-field-validation.ts",
    "app/validation/",
    "tests/checkout-simulator.test.ts",
    "tests/validation.test.ts",
    "tests/validation/",
  ],
  webhooks: [
    "app/limited-body.ts",
    "app/webhooks/shopify-webhook.server.ts",
    "app/webhooks/webhook-auth.server.ts",
    "app/webhooks/webhook-ingress.server.ts",
    "app/webhooks/webhook-request.server.ts",
    "app/webhooks/webhook-jobs.server.ts",
    "app/webhooks/webhooks.server.ts",
    "tests/webhook-jobs.test.ts",
    "tests/webhooks/",
  ],
};
const sharedMutationFiles = new Set([
  ".github/workflows/ci.yml",
  "config/coverage-policy.json",
  "package.json",
  "package-lock.json",
  "scripts/ci-lane.mjs",
  "scripts/run-critical-mutation.mjs",
  "scripts/patch-stryker-vitest.mjs",
  "stryker.critical.config.mjs",
  "vitest.config.ts",
]);

const matchesPath = (path, candidate) =>
  candidate.endsWith("/") ? path.startsWith(candidate) : path === candidate;

const metadataFiles = new Set([".gitignore", ".gitattributes", "LICENSE"]);
// Configurazioni di agenti, editor e strumenti locali: non entrano nell'artifact.
const operationalTooling = new Set([
  ".editorconfig",
  ".mcp.json",
  ".oxfmtrc.json",
  ".oxlintrc.json",
  "doctor.config.json",
  "knip.jsonc",
  "mise.toml",
]);
const isOperationalOnly = (path) =>
  isOperationalGovernance(path) ||
  path.startsWith(".github/") ||
  path.startsWith(".githooks/") ||
  path.startsWith("scripts/") ||
  path.startsWith(".claude/") ||
  path.startsWith(".codex/") ||
  operationalTooling.has(path);

// Script che cambiano artifact o installazione: un loro ritocco resta distribuito.
// `prepare` attiva solo gli hook Git locali ed è tooling, come i workflow.
const distributedScripts = /^(?:pre|post)?(?:build|install)(?::|$)/;

// Gli script richiamati da build e installazione decidono artifact e test: un loro diff
// deve eseguire build e suite applicativa, non i soli controlli operativi. Il manifest si
// legge dal checkout corrente, perché publish.yml esegue una copia del coordinatore fuori
// dal repository; senza manifest leggibile la risposta è `null` e ogni script vale build.
export function buildScriptsIn(directory = process.cwd()) {
  try {
    const { scripts = {} } = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"));
    return new Set(
      Object.entries(scripts)
        .filter(([name]) => distributedScripts.test(name))
        .flatMap(([, command]) => command.match(/scripts\/[\w.-]+\.mjs/g) ?? []),
    );
  } catch {
    return null;
  }
}

export function verificationSurface(files, buildScripts = buildScriptsIn()) {
  if (!files.length) return "runtime";
  if (files.every((file) => metadataFiles.has(file) || isContentDocumentation(file)))
    return "metadata";
  const isBuildScript = (file) =>
    buildScripts === null ? file.startsWith("scripts/") : buildScripts.has(file);
  if (
    files.every(
      (file) =>
        (isOperationalOnly(file) && !isBuildScript(file)) ||
        file.startsWith("site/") ||
        metadataFiles.has(file) ||
        isContentDocumentation(file),
    )
  )
    return "operations";
  return "runtime";
}

export function requiresDevelopmentDeploy(files) {
  return (
    files.length === 0 ||
    files.some(
      (path) =>
        !isOperationalOnly(path) &&
        !metadataFiles.has(path) &&
        !isContentDocumentation(path) &&
        !path.startsWith("tests/") &&
        !path.startsWith("benchmarks/") &&
        // Le configurazioni di Vitest e Stryker guidano solo i test, non l'artifact.
        !/^(?:vitest[^/]*\.config\.[^/]+|stryker\.[^/]+)$/.test(path) &&
        !path.startsWith("site/"),
    )
  );
}

export function packageManifestDistributed(before, after) {
  const distributed = ({ version: _version, scripts = {}, ...manifest }) => ({
    manifest,
    scripts: Object.fromEntries(
      Object.entries(scripts).filter(([name]) => distributedScripts.test(name)),
    ),
  });
  return !isDeepStrictEqual(distributed(before), distributed(after));
}

// Un diff illeggibile resta distribuito; `package.json` conta solo oltre versione e
// script di tooling.
export function releaseSurface(files, manifests) {
  if (files.length === 0) return { deploy: true, release: true };
  const distributed = files.filter(
    (path) =>
      path !== "package.json" ||
      !manifests?.before ||
      !manifests.after ||
      packageManifestDistributed(manifests.before, manifests.after),
  );
  const deploy = distributed.length > 0 && requiresDevelopmentDeploy(distributed);
  return {
    deploy,
    release:
      deploy ||
      distributed.some(
        (path) => path.startsWith("site/") || path === "scripts/prepare-pages-site.mjs",
      ),
  };
}

export function selectMutationDomains(files) {
  const normalized = [...new Set(files.filter(Boolean))];
  if (normalized.some((path) => sharedMutationFiles.has(path))) {
    return Object.keys(mutationDomains);
  }
  return Object.entries(mutationDomains)
    .filter(([, candidates]) =>
      normalized.some((path) => candidates.some((candidate) => matchesPath(path, candidate))),
    )
    .map(([domain]) => domain);
}
const isOperationalGovernance = (path) =>
  operationalDocs.has(path) || path.startsWith("docs/runbooks/");

const isContentDocumentation = (path) =>
  !isOperationalGovernance(path) &&
  (path === "README.md" ||
    path === "CHANGELOG.md" ||
    path === "CONTRIBUTING.md" ||
    path === "DESIGN.md" ||
    path === "LICENSE" ||
    path.startsWith("docs/"));

const isSecuritySensitive = (path) =>
  !path.startsWith("site/") &&
  (dependencyFiles.has(path) ||
    path.startsWith(".github/") ||
    path.startsWith("migrations/") ||
    path.startsWith("config/") ||
    path.startsWith("scripts/") ||
    path === "cloudflare.config.ts" ||
    /^shopify\..*\.toml$/.test(path) ||
    /(?:auth|billing|crypto|privacy|session|webhook)/i.test(path));

const isKnownPath = (path) =>
  metadataFiles.has(path) ||
  isContentDocumentation(path) ||
  isOperationalOnly(path) ||
  isSecuritySensitive(path) ||
  /^(?:app|workers|extensions|tests|site|public|benchmarks)\//.test(path) ||
  /^(?:tsconfig[^/]*\.json|vitest[^/]*\.config\.[^/]+|vite\.config\.ts|react-router\.config\.ts|stryker\.[^/]+)$/.test(
    path,
  );

export function classifyCiLane(files, { base = "", head = "", eventName = "", refName = "" } = {}) {
  const normalized = [...new Set(files.filter(Boolean))].toSorted();
  if ((base === "main" && head === "develop") || (eventName === "push" && refName === "main")) {
    return {
      lane: "promotion",
      dependencyReview: false,
      e2e: false,
      reactDoctor: false,
      mutationDomains: [],
      surface: "promotion",
      coverageMode: "none",
      deployDevelopment: false,
      files: normalized,
    };
  }
  // La selezione restringe solo il feedback delle PR: ciò che entra in develop passa la
  // suite completa prima di poter raggiungere main (D-233).
  if (normalized.length === 0 || (eventName === "push" && refName === "develop")) {
    return {
      lane: "full",
      dependencyReview: true,
      e2e: true,
      reactDoctor: true,
      mutationDomains: Object.keys(mutationDomains),
      surface: "runtime",
      coverageMode: "full",
      deployDevelopment: requiresDevelopmentDeploy(normalized),
      files: normalized,
    };
  }
  if (normalized.every(isContentDocumentation)) {
    return {
      lane: "docs",
      dependencyReview: false,
      e2e: false,
      reactDoctor: false,
      mutationDomains: [],
      surface: "metadata",
      coverageMode: "none",
      deployDevelopment: false,
      files: normalized,
    };
  }
  const full = normalized.some(
    (path) => isOperationalGovernance(path) || isSecuritySensitive(path) || !isKnownPath(path),
  );
  const surface = verificationSurface(normalized);
  return {
    lane: full ? "full" : "standard",
    dependencyReview: normalized.some((path) => dependencyFiles.has(path)),
    e2e: surface === "runtime" || normalized.some((path) => path.startsWith("site/")),
    surface,
    coverageMode:
      surface === "metadata" ? "none" : surface === "operations" ? "operations" : "full",
    deployDevelopment: requiresDevelopmentDeploy(normalized),
    reactDoctor: normalized.some(
      (path) =>
        !path.startsWith("site/") && (path.startsWith("app/") || /\.(?:jsx?|tsx?|css)$/.test(path)),
    ),
    mutationDomains: selectMutationDomains(normalized),
    files: normalized,
  };
}

// Una corsia è completa quando esegue la stessa suite del push su develop: solo la sua run
// PR può sostituirla a tree identico (D-233).
export function isCompleteSuite(result) {
  return (
    result.lane === "full" &&
    result.surface === "runtime" &&
    result.coverageMode === "full" &&
    result.e2e === true &&
    Object.keys(mutationDomains).every((domain) => result.mutationDomains.includes(domain))
  );
}

export function parseChangedFiles(output) {
  const fields = output.split("\0");
  const files = [];
  for (let index = 0; index < fields.length;) {
    const status = fields[index++];
    if (!status) continue;
    const source = fields[index++];
    if (source) files.push(source);
    if (status.startsWith("R") || status.startsWith("C")) {
      const destination = fields[index++];
      if (destination) files.push(destination);
    }
  }
  return files;
}

export function changedFiles(
  baseSha,
  headSha,
  { cwd = process.cwd(), execute = execFileSync } = {},
) {
  if (!/^[0-9a-f]{40}$/.test(baseSha) || !/^[0-9a-f]{40}$/.test(headSha)) return [];
  const output = execute(
    "git",
    [
      "diff",
      "--name-status",
      "-z",
      "--find-renames",
      "--diff-filter=ACMRD",
      `${baseSha}...${headSha}`,
    ],
    { cwd, encoding: "utf8" },
  );
  return parseChangedFiles(output);
}

function argument(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function main() {
  const baseSha = argument("--base-sha") ?? "";
  const headSha = argument("--head-sha") ?? "";
  const result = classifyCiLane(changedFiles(baseSha, headSha), {
    base: argument("--base-ref") ?? "",
    head: argument("--head-ref") ?? "",
    eventName: argument("--event-name") ?? "",
    refName: argument("--ref-name") ?? "",
  });
  const outputs = [
    `lane=${result.lane}`,
    `dependency_review=${result.dependencyReview}`,
    `e2e=${result.e2e}`,
    `react_doctor=${result.reactDoctor}`,
    `surface=${result.surface}`,
    `coverage_mode=${result.coverageMode}`,
    `deploy_development=${result.deployDevelopment}`,
    `mutation_matrix=${JSON.stringify(result.mutationDomains)}`,
    `complete=${isCompleteSuite(result)}`,
  ];
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(process.env.GITHUB_OUTPUT, `${outputs.join("\n")}\n`);
  console.log(JSON.stringify(result, null, 2));
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectExecution) main();
