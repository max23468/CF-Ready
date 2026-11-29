import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

import { build } from "esbuild";

export const publicPricingPages = { it: "index.html", en: "en/index.html" };

export async function loadPublicPlans() {
  const { outputFiles } = await build({
    absWorkingDir: fileURLToPath(new URL("../", import.meta.url)),
    stdin: {
      contents: `
        import { NEW_CUSTOMER_GENERATION } from "./app/billing/domain";
        import { planFor } from "./app/plans.server";
        export default {
          monthly: planFor(NEW_CUSTOMER_GENERATION, "monthly"),
          annual: planFor(NEW_CUSTOMER_GENERATION, "annual"),
        };
      `,
      resolveDir: fileURLToPath(new URL("../", import.meta.url)),
    },
    bundle: true,
    format: "esm",
    platform: "node",
    write: false,
  });
  const { default: plans } = await import(
    `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`
  );
  return plans;
}

export function syncPublicPricing(html, locale, plans) {
  const catalog = {
    it: { monthly: "Mensile", annual: "Annuale" },
    en: { monthly: "Monthly", annual: "Annual" },
  };
  const pageUrl = locale === "it" ? "https://cfready.it/#prezzo" : "https://cfready.it/en/#pricing";
  let updated = html;
  const offers = Object.entries(plans).map(([kind, { amount, currency, interval }]) => {
    const marker = new RegExp(`(<strong data-plan-price="${kind}">)[^<]*(</strong>)`);
    if (!marker.test(html)) throw new Error(`Importo ${kind} assente dalla Home ${locale}.`);
    const amountText = new Intl.NumberFormat(locale, { style: "currency", currency }).format(
      amount,
    );
    updated = updated.replace(marker, (_, start, end) => start + amountText + end);
    return {
      "@type": "Offer",
      name: catalog[locale][kind],
      url: pageUrl,
      price: amount,
      priceCurrency: currency,
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: amount,
        priceCurrency: currency,
        unitCode: interval === "ANNUAL" ? "ANN" : "MON",
        billingIncrement: 1,
      },
    };
  });
  const structuredData = /(<script type="application\/ld\+json">)([^<]+)(<\/script>)/;
  if (!structuredData.test(html)) throw new Error(`JSON-LD assente dalla Home ${locale}.`);
  return updated.replace(structuredData, (_, start, json, end) => {
    const data = JSON.parse(json);
    const app = data["@graph"].find((entry) => entry["@type"] === "SoftwareApplication");
    app.offers = offers;
    return start + JSON.stringify(data) + end;
  });
}

export async function writePublicPricing(siteDirectory = new URL("../site/", import.meta.url)) {
  const plans = await loadPublicPlans();
  for (const [locale, path] of Object.entries(publicPricingPages)) {
    const file = new URL(path, siteDirectory);
    const html = readFileSync(file, "utf8");
    const updated = syncPublicPricing(html, locale, plans);
    if (updated !== html) writeFileSync(file, updated);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await writePublicPricing();
}
