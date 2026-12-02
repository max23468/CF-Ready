import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

// D-175: eccezioni temporanee, ciascuna con scadenza. Un avviso ammesso non copre gli altri:
// basta un avviso diverso, o la scadenza superata, perché l'audit torni a bloccare.
const AUDIT_EXCEPTIONS = [
  // `minimatch` e `glob` arrivano solo da lint, test, mutation e codegen della Function; le
  // versioni corrette (11 e 14) sono major che i pacchetti che li usano non accettano ancora.
  // Approvata dall'owner il 1° novembre e prorogata l'11 novembre: l'11 novembre le ultime
  // versioni di test-exclude, Stryker, graphql-config ed eslint richiedono ancora le major vecchie.
  { advisory: "GHSA-g3hv-75wg-m249", until: "2026-12-31" },
  { advisory: "GHSA-3g3m-2fjr-6pw4", until: "2026-12-31" },
  // Secondo avviso su `minimatch` (`escape()`), stessi pacchetti di sviluppo: la correzione esiste
  // solo dalla 11.0.8, che Stryker e graphql-config non accettano ancora. Approvata dall'owner
  // il 2 dicembre.
  { advisory: "GHSA-c859-jr93-m5j4", until: "2026-12-31" },
  // `picomatch` arriva solo da Vite, Vitest, knip e codegen della Function e non entra nel Worker
  // né nel checkout; il 17 novembre l'ultima versione (4.0.7) è ancora vulnerabile. Approvata
  // dall'owner il 17 novembre.
  { advisory: "GHSA-fc5q-39xc-vjpf", until: "2026-12-31" },
];

export function verifySecurityAudit(
  report,
  today = new Date().toISOString().slice(0, 10),
  exceptions = AUDIT_EXCEPTIONS,
) {
  if (
    report.auditReportVersion !== 2 ||
    !report.vulnerabilities ||
    typeof report.metadata?.vulnerabilities?.total !== "number"
  ) {
    throw new Error("Report npm audit non valido.");
  }
  if (!report.metadata.vulnerabilities.total && !Object.keys(report.vulnerabilities).length) return;
  const allowed = new Set(
    exceptions.filter((exception) => today <= exception.until).map(({ advisory }) => advisory),
  );
  const advisories = Object.values(report.vulnerabilities).flatMap((vulnerability) =>
    (vulnerability.via ?? []).filter((via) => typeof via === "object"),
  );
  const blocking = advisories.filter(
    (advisory) =>
      !allowed.has(
        String(advisory.url ?? "")
          .split("/")
          .pop(),
      ),
  );
  if (advisories.length === 0 || blocking.length > 0) {
    throw new Error("npm audit ha rilevato vulnerabilità.");
  }
}

function main() {
  const result = spawnSync("npm", ["audit", "--json"], { encoding: "utf8" });
  if (!result.stdout) throw new Error("npm audit non ha restituito un report JSON.");
  verifySecurityAudit(JSON.parse(result.stdout));
  console.log("Security audit superato: nessuna vulnerabilità fuori dalle eccezioni D-175.");
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectExecution) main();
