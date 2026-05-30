import { Schema, model } from 'mongoose';

// Subdocument schema — no separate collection, no independent _id queries
// Analogy: EF Core owned entity / value object with no own DbSet
const signalSchema = new Schema(
  {
    source: {
      type: String,
      required: true,
      enum: ['twitter', 'reddit', 'news', 'instagram', 'manual'],
    },
    content: {
      type: String,
      required: true,
      maxlength: [500, 'Signal content exceeds 500 chars'],
    },
    sentiment: {
      type: Number,
      min: -1,
      max: 1,
      default: 0,
    },
    capturedAt: {
      type: Date,
      default: Date.now,
    },
    url: {
      type: String,
      trim: true,
    },
  },
  { _id: true } // keep _id so clients can reference individual signals if needed
);

const metricsSchema = new Schema(
  {
    volume: { type: Number, default: 0, min: 0 },
    velocity: { type: Number, default: 0 },  // change rate per hour
    reach: { type: Number, default: 0, min: 0 },
    sentimentScore: { type: Number, default: 0, min: -1, max: 1 },
    peakAt: { type: Date },
  },
  { _id: false } // pure value object — no identity needed
);

const trendSchema = new Schema(
  {
    keyword: {
      type: String,
      required: [true, 'Keyword required'],
      trim: true,
      lowercase: true,
      maxlength: [100, 'Keyword exceeds 100 chars'],
    },
    // DBRef-style reference — mongoose populates this on demand
    // Analogy: EF Core navigation property backed by a FK column
    geo: {
      type: Schema.Types.ObjectId,
      ref: 'Geo',
      required: [true, 'Geo reference required'],
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    metrics: {
      type: metricsSchema,
      default: () => ({}),
    },
    // Embedded array of subdocuments — atomic, no join, always co-loaded
    signals: {
      type: [signalSchema],
      default: [],
      validate: {
        validator: (v) => v.length <= 500,
        message: 'signals array exceeds 500 entries — archive old signals',
      },
    },
    expiresAt: {
      type: Date,
      index: { expires: 0 }, // TTL index: mongo deletes doc when Date passes
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound index covering the dominant query pattern: active trends per geo
trendSchema.index({ geo: 1, isActive: 1, 'metrics.volume': -1 });
// Text index for keyword search
trendSchema.index({ keyword: 'text' });

export const Trend = model('Trend', trendSchema);
