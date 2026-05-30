import DataLoader from 'dataloader';
import { Trend } from '../models/Trend.js';

/**
 * Batch function: DataLoader collects all geo IDs queued within a single
 * event-loop tick, then calls this ONCE with the full array.
 *
 * Analogy: EF Core .Include(g => g.Trends) — one JOIN query for all geos —
 * except DataLoader fires automatically, only for fields the client requested.
 *
 * Must return results in the SAME ORDER as the input keys array.
 * DataLoader uses index alignment, not key matching, to distribute results.
 */
async function batchTrendsByGeoId(geoIds) {
  const trends = await Trend.find({
    geo: { $in: geoIds },
    isActive: true,
  })
    .sort({ 'metrics.volume': -1 })
    .lean(); // lean() returns plain JS objects — ~2x faster, no mongoose doc overhead

  // Group into a Map<geoId, Trend[]> for O(1) lookup during result assembly
  const trendsByGeo = new Map(geoIds.map((id) => [id.toString(), []]));

  for (const trend of trends) {
    const key = trend.geo.toString();
    if (trendsByGeo.has(key)) {
      trendsByGeo.get(key).push(trend);
    }
  }

  // Return in input-key order — DataLoader contract
  return geoIds.map((id) => trendsByGeo.get(id.toString()) ?? []);
}

/**
 * Factory called once per request in the Apollo context builder.
 * A new DataLoader per request = per-request cache (no stale data across requests).
 * Reusing a single DataLoader across requests would cache indefinitely — wrong for a
 * trend aggregator where data changes constantly.
 */
export function createLoaders() {
  return {
    trendsByGeo: new DataLoader(batchTrendsByGeoId, {
      // maxBatchSize: default 1000 — fine for our case
      // cache: true by default — within one request, same geoId won't re-query
    }),
  };
}
