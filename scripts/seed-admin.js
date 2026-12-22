/**
 * One-time helper: create the first admin when no users exist.
 * Usage: node scripts/seed-admin.js
 * Optional env: SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { connectDB, disconnectDB } = require('../src/config/db');
const { User } = require('../src/models/User');

async function main() {
  await connectDB();

  const count = await User.countDocuments();
  if (count > 0) {
    console.log('[seed] Users already exist — skipping.');
    await disconnectDB();
    return;
  }

  const name = process.env.SEED_ADMIN_NAME || 'Admin';
  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@unityauto.com').toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || 'admin12345';

  await User.create({
    name,
    email,
    password,
    role: 'admin',
    status: 'active',
  });

  console.log(`[seed] Created admin user: ${email}`);
  await disconnectDB();
}

main().catch(async (err) => {
  console.error('[seed] Failed', err);
  await disconnectDB().catch(() => {});
  process.exit(1);
});