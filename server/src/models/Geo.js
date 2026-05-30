import { Schema, model } from 'mongoose';

const geoSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Location name required'],
      trim: true,
      maxlength: [120, 'Name exceeds 120 chars'],
    },
    // GeoJSON Point: { type: "Point", coordinates: [lng, lat] }
    // coordinates order is [longitude, latitude] — GeoJSON spec, not intuitive
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
        validate: {
          validator: (v) =>
            Array.isArray(v) &&
            v.length === 2 &&
            v[0] >= -180 && v[0] <= 180 &&
            v[1] >= -90  && v[1] <= 90,
          message: 'coordinates must be [lng(-180..180), lat(-90..90)]',
        },
      },
    },
    country: {
      type: String,
      trim: true,
    },
    timezone: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    // virtuals are NOT included in toObject/toJSON by default — opt-in here
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// 2dsphere index enables $near, $geoWithin, $geoIntersects queries
geoSchema.index({ location: '2dsphere' });
// Compound: fast lookup by name + country
geoSchema.index({ name: 1, country: 1 });

export const Geo = model('Geo', geoSchema);
