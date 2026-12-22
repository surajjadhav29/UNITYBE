const dns = require('dns');
const mongoose = require('mongoose');
const { mongodbUri } = require('./env');

mongoose.set('strictQuery', true);

/** Avoid Windows SRV lookup failures when the system DNS refuses querySrv (ECONNREFUSED). */
function configureDnsForAtlas() {
  const servers = dns.getServers();
  const fallback = ['8.8.8.8', '1.1.1.1'];
  const merged = [...servers];
  for (const s of fallback) {
    if (!merged.includes(s)) merged.push(s);
  }
  dns.setServers(merged);
}

function maskMongoUri(uri) {
  try {
    const normalized = uri.replace(/^mongodb\+srv/i, 'https').replace(/^mongodb/i, 'http');
    const url = new URL(normalized);
    if (url.password) url.password = '***';
    const scheme = /^mongodb\+srv/i.test(uri) ? 'mongodb+srv' : 'mongodb';
    const auth = url.username ? `${url.username}:${url.password}@` : '';
    const db = url.pathname?.replace(/^\//, '').split('/')[0] ?? '';
    const pathPart = db ? `/${db}` : '';
    return `${scheme}://${auth}${url.hostname}${url.port ? `:${url.port}` : ''}${pathPart}`;
  } catch {
    return '(could not parse URI)';
  }
}

/**
 * Connect to MongoDB Atlas using MONGODB_URI from .env.
 * @returns {Promise<typeof mongoose>}
 */
async function connectDB() {
  const uri = mongodbUri();
  const safeUri = maskMongoUri(uri);

  if (mongoose.connection.readyState === 1) {
    console.log('[db] Already connected');
    return mongoose;
  }

  try {
    configureDnsForAtlas();
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10_000,
    });

    console.log('[db] Connected to MongoDB Atlas');
    console.log(`[db] Target: ${safeUri}`);
    return mongoose;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[db] MongoDB connection failed');
    console.error(`[db] Target: ${safeUri}`);
    console.error(`[db] ${message}`);
    throw error;
  }
}

/**
 * Gracefully close the Mongoose connection (for scripts/tests).
 */
async function disconnectDB() {
  if (mongoose.connection.readyState === 0) {
    return;
  }
  await mongoose.disconnect();
  console.log('[db] Disconnected');
}

module.exports = { connectDB, disconnectDB };