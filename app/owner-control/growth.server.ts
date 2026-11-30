import { PARTNER_RELATIONSHIP_EVENT_TYPES as TYPES } from "../owner-notifications/model";
import {
  forEachPartnerPage,
  partnerEvents,
  type PartnerInstallConfig,
} from "../owner-notifications/partner-api.server";
import { readCachedReport } from "./repository.server";
import { isMerchantStore, readExcludedStoreDomains } from "./review-stores";

const GROWTH_CACHE_KEY = "growth_v2";
const GROWTH_CACHE_TTL_MS = 15 * 60 * 1000;

const GROWTH_QUERY = `#graphql
  query OwnerControlGrowth(
    $appId: ID!, $after: String, $occurredAtMin: DateTime!,
    $occurredAtMax: DateTime!, $first: Int!
  ) {
    app(id: $appId) {
      events(
        first: $first, after: $after,
        occurredAtMin: $occurredAtMin, occurredAtMax: $occurredAtMax,
        types: [
          RELATIONSHIP_INSTALLED RELATIONSHIP_REACTIVATED
          RELATIONSHIP_DEACTIVATED RELATIONSHIP_UNINSTALLED
        ]
      ) {
        edges { cursor node { type occurredAt shop { name myshopifyDomain } } }
        pageInfo { hasNextPage }
      }
    }
  }
`;

type GrowthType = (typeof TYPES)[number];
type GrowthCounts = Record<GrowthType, number>;
type GrowthReport = {
  generatedAt: string;
  days7: GrowthCounts;
  days28: GrowthCounts;
};

export function readGrowthReport(
  db: D1Database,
  config: PartnerInstallConfig,
  options: { now?: Date; force?: boolean } = {},
) {
  const now = options.now ?? new Date();
  return readCachedReport(
    db,
    GROWTH_CACHE_KEY,
    { now, force: options.force, ttlMs: GROWTH_CACHE_TTL_MS },
    () => fetchGrowthReport(db, config, now),
  );
}

async function fetchGrowthReport(
  db: D1Database,
  config: PartnerInstallConfig,
  now: Date,
): Promise<GrowthReport> {
  const excludedDomains = await readExcludedStoreDomains(db);
  const start28 = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);
  const start7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const days28 = emptyCounts();
  const days7 = emptyCounts();

  await forEachPartnerPage<{
    type?: string;
    occurredAt?: string;
    shop?: { name?: string | null; myshopifyDomain?: string | null } | null;
  }>(
    config,
    GROWTH_QUERY,
    { occurredAtMin: start28.toISOString(), occurredAtMax: now.toISOString() },
    { connection: partnerEvents },
    (nodes) => {
      for (const node of nodes) {
        if (
          !node ||
          !TYPES.includes(node.type as GrowthType) ||
          typeof node.occurredAt !== "string" ||
          !Number.isFinite(Date.parse(node.occurredAt))
        ) {
          throw new Error("partner_api_invalid_growth_event");
        }
        if (!isMerchantStore(node.shop, excludedDomains)) continue;
        const type = node.type as GrowthType;
        days28[type] += 1;
        if (Date.parse(node.occurredAt) >= start7.getTime()) days7[type] += 1;
      }
    },
  );
  return { generatedAt: now.toISOString(), days7, days28 };
}

function emptyCounts(): GrowthCounts {
  return Object.fromEntries(TYPES.map((type) => [type, 0])) as GrowthCounts;
}
