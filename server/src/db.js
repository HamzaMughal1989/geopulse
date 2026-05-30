import mongoose from 'mongoose';

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) throw new Error('MONGO_URI environment variable is required');

export async function connectDB() {
  mongoose.connection.on('connected', () =>
    console.log('[mongo] connected:', mongoose.connection.name)
  );
  mongoose.connection.on('error', (err) =>
    console.error('[mongo] error:', err.message)
  );
  mongoose.connection.on('disconnected', () =>
    console.warn('[mongo] disconnected')
  );

  await mongoose.connect(MONGO_URI, {
    // mongoose 7+ drops most options, but these are still valid
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
