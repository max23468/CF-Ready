# Controlli ufficiali Shopify a ogni release

Gli App security checks Shopify girano in CI a ogni PR, nel job obbligatorio
`verify`, con `npm run security:app` su `shopify.app.toml` (D-209). La scansione
è deterministica: blocca ogni finding high non elencato in
[known-deterministic-findings.json](../evidence/shopify-security/known-deterministic-findings.json)
e in locale non si ripete come gate. La review del coding agent prevista dagli
App security checks non si esegue (D-241).

## Fonti

- [App security checks](https://shopify.dev/docs/apps/build/security/app-security-checks)
- [CLI check](https://shopify.dev/docs/api/shopify-cli/app/app-security-check):
  `--blocking` controlla l'exit code dei finding deterministici.

## Falsi positivi

Un nuovo falso positivo deterministico si aggiunge, con il motivo e i
riferimenti al codice, a `known-deterministic-findings.json` nella stessa PR che
lo introduce: la CI torna verde solo dopo la verifica. Non si aggiungono
esclusioni alla scansione per ottenere un esito favorevole.

## Storico

[baseline.md](../evidence/shopify-security/baseline.md) e
[agent-findings.json](../evidence/shopify-security/agent-findings.json)
conservano le review dell'agente fino alla 2.13.4 e non si aggiornano più.
