import { GraphQLScalarType, Kind } from 'graphql';
import { Geo } from '../models/Geo.js';
import { Trend } from '../models/Trend.js';

// Custom DateTime scalar — serialize to ISO string, parse from string or number
const DateTimeScalar = new GraphQLScalarType({
  name: 'DateTime',
  description: 'ISO-8601 date-time string',
  serialize: (value) => (value instanceof Date ? value.toISOString() : value),
  parseValue: (value) => new Date(value),
  parseLiteral: (ast) =>
    ast.kind === Kind.STRING ? new Date(ast.value) : null,
});

export const resolvers = {
  DateTime: DateTimeScalar,

  // ─── Query resolvers ────────────────────────────────────────────────────────

  Query: {
    /**
     * Root resolver — fetch all Geo documents.
     * .lean() for raw POJO speed; the Geo.trends field resolver handles trends.
     * No N+1 here yet — that risk is in the field resolver below.
     */
    activeGeos: async () => {
      return Geo.find({}).sort({ name: 1 }).lean();
    },

    /**
     * Single trend lookup. Returns null (not error) when not found —
     * idiomatic GraphQL: nullable return type signals "may not exist".
     */
    trendDetails: async (_parent, { id }) => {
      return Trend.findById(id).lean();
    },
  },

  // ─── Geo field resolvers ────────────────────────────────────────────────────

  Geo: {
    id: (parent) => parent._id.toString(),

    location: (parent) => ({
      longitude: parent.location.coordinates[0],
      latitude: parent.location.coordinates[1],
    }),

    /**
     * THE critical resolver. Without DataLoader:
     *   3 geos → 3 separate Trend.find() calls = N+1
     *
     * With DataLoader:
     *   DataLoader queues all 3 geo IDs within this event-loop tick,
     *   then batchTrendsByGeoId fires ONCE with [id1, id2, id3].
     *   Result: 1 MongoDB query regardless of how many geos are returned.
     *
     * includeInactive arg: when true, bypass the DataLoader (which only
     * caches active trends) and hit MongoDB directly.
     */
    trends: async (parent, { includeInactive = false }, { loaders }) => {
      if (includeInactive) {
        return Trend.find({ geo: parent._id }).sort({ 'metrics.volume': -1 }).lean();
      }
      return loaders.trendsByGeo.load(parent._id);
    },
  },

  // ─── Trend field resolvers ──────────────────────────────────────────────────

  Trend: {
    id: (parent) => parent._id.toString(),

    geo: async (parent) => {
      return Geo.findById(parent.geo).lean();
    },

    /**
     * Signals are embedded — no DB call. Filter in memory.
     * Cheap because embedded arrays are already in the parent document.
     */
    signals: (parent, { minSentiment, maxSentiment }) => {
      let signals = parent.signals ?? [];

      if (minSentiment !== undefined) {
        signals = signals.filter((s) => s.sentiment >= minSentiment);
      }
      if (maxSentiment !== undefined) {
        signals = signals.filter((s) => s.sentiment <= maxSentiment);
      }

      return signals.sort((a, b) => b.capturedAt - a.capturedAt);
    },
  },

  // ─── Signal field resolvers ─────────────────────────────────────────────────

  Signal: {
    // MongoDB subdocument _id is an ObjectId — expose as string ID
    id: (parent) => parent._id.toString(),
  },
};
