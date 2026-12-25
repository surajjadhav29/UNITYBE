/**
 * Seed default CRM roles with module-based permissions.
 * Usage: node scripts/seed-roles.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { connectDB, disconnectDB } = require('../src/config/db');
const { Role } = require('../src/models/Role');
const { MODULE_KEYS } = require('../src/constants/modules');

const DEFAULT_ROLES = [
  {
    name: 'admin',
    permissions: [...MODULE_KEYS],
  },
  {
    name: 'manager',
    permissions: MODULE_KEYS.filter((k) => k !== 'users'),
  },
  {
    name: 'salesperson',
    permissions: [
      'leads',
      'follow_ups',
      'appointments',
      'stock_vehicle',
      'book_vehicle',
      'contact_us',
    ],
  },
];

async function main() {
  await connectDB();
  for (const def of DEFAULT_ROLES) {
    const existing = await Role.findOne({ name: def.name });
    if (existing) {
      existing.permissions = def.permissions;
      await existing.save();
      console.log(`[seed-roles] Updated role: ${def.name}`);
    } else {
      await Role.create(def);
      console.log(`[seed-roles] Created role: ${def.name}`);
    }
  }
  await disconnectDB();
}

main().catch(async (err) => {
  console.error('[seed-roles] Failed', err);
  await disconnectDB().catch(() => {});
  process.exit(1);
});