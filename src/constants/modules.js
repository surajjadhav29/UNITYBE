/**
 * CRM module keys stored on Role.permissions.
 * Granting a module gives full access within that module (no per-action flags).
 */
const CRM_MODULES = [
  { key: 'leads', label: 'Leads' },
  { key: 'follow_ups', label: 'Follow-ups' },
  { key: 'appointments', label: 'Appointments' },
  { key: 'stock_vehicle', label: 'Stock Vehicle' },
  { key: 'book_vehicle', label: 'Book Vehicle' },
  { key: 'reports', label: 'Reports' },
  { key: 'analysis', label: 'Analysis' },
  { key: 'users', label: 'Users' },
  { key: 'team', label: 'Team' },
  { key: 'contact_us', label: 'Contact Us' },
];

const MODULE_KEYS = CRM_MODULES.map((m) => m.key);

const MODULE_LABEL_BY_KEY = Object.fromEntries(CRM_MODULES.map((m) => [m.key, m.label]));

function isValidModuleKey(key) {
  return MODULE_KEYS.includes(key);
}

function normalizeModulePermissions(value) {
  if (value == null) return { permissions: [] };
  if (!Array.isArray(value)) {
    return { error: 'permissions must be an array of module keys.' };
  }
  const unique = [...new Set(value.map((p) => String(p).trim()).filter(Boolean))];
  const invalid = unique.filter((k) => !isValidModuleKey(k));
  if (invalid.length) {
    return { error: `Invalid module(s): ${invalid.join(', ')}` };
  }
  return { permissions: unique };
}

/** Defaults when user has no assignedRole catalog entry. */
function defaultModulesForAuthRole(role) {
  if (role === 'admin') return [...MODULE_KEYS];
  if (role === 'manager') {
    return MODULE_KEYS.filter((k) => k !== 'users');
  }
  return ['leads', 'follow_ups', 'appointments', 'stock_vehicle', 'book_vehicle', 'contact_us'];
}

module.exports = {
  CRM_MODULES,
  MODULE_KEYS,
  MODULE_LABEL_BY_KEY,
  isValidModuleKey,
  normalizeModulePermissions,
  defaultModulesForAuthRole,
};