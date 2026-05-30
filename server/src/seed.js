import { connectDB, disconnectDB } from './db.js';
import { Geo } from './models/Geo.js';
import { Trend } from './models/Trend.js';

const geoData = [
  {
    name: 'New York City',
    country: 'US',
    timezone: 'America/New_York',
    location: { type: 'Point', coordinates: [-74.006, 40.7128] },
  },
  {
    name: 'London',
    country: 'GB',
    timezone: 'Europe/London',
    location: { type: 'Point', coordinates: [-0.1276, 51.5074] },
  },
  {
    name: 'Tokyo',
    country: 'JP',
    timezone: 'Asia/Tokyo',
    location: { type: 'Point', coordinates: [139.6917, 35.6895] },
  },
];

async function seed() {
  await connectDB();

  // Idempotent: wipe existing seed data so re-runs don't duplicate
  await Geo.deleteMany({});
  await Trend.deleteMany({});
  console.log('[seed] cleared existing data');

  const geos = await Geo.insertMany(geoData);
  console.log(`[seed] inserted ${geos.length} geos`);

  const [nyc, london, tokyo] = geos;

  const trends = await Trend.insertMany([
    {
      keyword: 'heatwave',
      geo: nyc._id,
      isActive: true,
      metrics: {
        volume: 42800,
        velocity: 312,
        reach: 1200000,
        sentimentScore: -0.4,
        peakAt: new Date('2025-07-14T14:00:00Z'),
      },
      signals: [
        {
          source: 'twitter',
          content: 'NYC hitting 104°F today. Stay hydrated. #heatwave',
          sentiment: -0.6,
          capturedAt: new Date('2025-07-14T13:22:00Z'),
          url: 'https://twitter.com/example/1',
        },
        {
          source: 'news',
          content: 'Mayor declares heat emergency as temperatures break records',
          sentiment: -0.5,
          capturedAt: new Date('2025-07-14T11:00:00Z'),
          url: 'https://news.example.com/nyc-heat',
        },
        {
          source: 'reddit',
          content: 'Anyone else stuck inside? My AC is barely keeping up.',
          sentiment: -0.3,
          capturedAt: new Date('2025-07-14T12:45:00Z'),
        },
      ],
    },
    {
      keyword: 'tube strike',
      geo: london._id,
      isActive: true,
      metrics: {
        volume: 18900,
        velocity: 95,
        reach: 580000,
        sentimentScore: -0.7,
        peakAt: new Date('2025-07-14T08:30:00Z'),
      },
      signals: [
        {
          source: 'twitter',
          content: 'Tube strike chaos at King\'s Cross. Platform packed.',
          sentiment: -0.8,
          capturedAt: new Date('2025-07-14T08:10:00Z'),
          url: 'https://twitter.com/example/2',
        },
        {
          source: 'news',
          content: 'TfL workers walk out in pay dispute; all lines affected',
          sentiment: -0.7,
          capturedAt: new Date('2025-07-14T07:00:00Z'),
          url: 'https://news.example.com/london-strike',
        },
      ],
    },
    {
      keyword: 'cherry blossom',
      geo: tokyo._id,
      isActive: true,
      metrics: {
        volume: 67200,
        velocity: 440,
        reach: 3100000,
        sentimentScore: 0.9,
        peakAt: new Date('2025-04-01T10:00:00Z'),
      },
      signals: [
        {
          source: 'instagram',
          content: 'Shinjuku Gyoen in full bloom 🌸 #sakura #tokyo',
          sentiment: 0.95,
          capturedAt: new Date('2025-04-01T09:30:00Z'),
          url: 'https://instagram.com/example/3',
        },
        {
          source: 'twitter',
          content: 'Best sakura spots thread — Ueno, Chidorigafuchi, Meguro River',
          sentiment: 0.85,
          capturedAt: new Date('2025-04-01T08:00:00Z'),
        },
      ],
    },
    {
      keyword: 'subway delay',
      geo: nyc._id,
      isActive: false,
      metrics: {
        volume: 9100,
        velocity: 12,
        reach: 210000,
        sentimentScore: -0.55,
      },
      signals: [
        {
          source: 'twitter',
          content: 'A train suspended between Jay St and Hoyt. Use the C.',
          sentiment: -0.6,
          capturedAt: new Date('2025-07-13T18:42:00Z'),
        },
      ],
    },
  ]);

  console.log(`[seed] inserted ${trends.length} trends`);
  trends.forEach((t) =>
    console.log(`  • ${t.keyword} (geo: ${t.geo}) — ${t.signals.length} signals`)
  );

  await disconnectDB();
  console.log('[seed] done');
}

seed().catch((err) => {
  console.error('[seed] fatal:', err);
  process.exit(1);
});
