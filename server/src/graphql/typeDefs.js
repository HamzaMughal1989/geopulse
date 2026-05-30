import { gql } from 'apollo-server';

export const typeDefs = gql`
  # --- Scalars & shared types ---

  """
  ISO-8601 date-time string. Serialized as String; parse with new Date() on client.
  """
  scalar DateTime

  # --- Geo ---

  """
  GeoJSON Point coordinates [longitude, latitude].
  Kept as a dedicated type so clients can destructure precisely.
  """
  type GeoCoordinates {
    longitude: Float!
    latitude: Float!
  }

  type Geo {
    id: ID!
    name: String!
    country: String
    timezone: String
    location: GeoCoordinates!

    """
    Resolved via DataLoader — batched, never N+1.
    Returns only active trends unless includeInactive is true.
    """
    trends(includeInactive: Boolean): [Trend!]!

    createdAt: DateTime!
    updatedAt: DateTime!
  }

  # --- Metrics (embedded value object) ---

  type Metrics {
    volume: Int!
    velocity: Float!
    reach: Int!
    sentimentScore: Float!
    peakAt: DateTime
  }

  # --- Signal (embedded subdocument) ---

  enum SignalSource {
    twitter
    reddit
    news
    instagram
    manual
  }

  type Signal {
    id: ID!
    source: SignalSource!
    content: String!
    sentiment: Float!
    capturedAt: DateTime!
    url: String
  }

  # --- Trend ---

  type Trend {
    id: ID!
    keyword: String!
    isActive: Boolean!
    metrics: Metrics!

    """
    Embedded signals — always co-loaded with the parent trend document.
    Supports optional sentiment filtering.
    """
    signals(minSentiment: Float, maxSentiment: Float): [Signal!]!

    """
    Parent geo — resolved from the geo ObjectId reference on the document.
    """
    geo: Geo!

    createdAt: DateTime!
    updatedAt: DateTime!
  }

  # --- Queries ---

  type Query {
    """
    All geos. Each geo's trends field is DataLoader-batched.
    """
    activeGeos: [Geo!]!

    """
    Single trend with full embedded signals array.
    """
    trendDetails(id: ID!): Trend
  }
`;
