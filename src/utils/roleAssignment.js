const { Role } = require('../models/Role');
const { ROLES } = require('../models/User');

function authRoleFromCatalogName(name) {
  const n = String(name).toLowerCase();
  if (n === 'admin') return 'admin';
  if (n === 'manager') return 'manager';
  if (['salesperson', 'sales', 'staff'].includes(n)) return 'salesperson';
  return 'salesperson';
}

/**
 * @returns {Promise<{ role?: string, assignedRole?: import('mongoose').Types.ObjectId | null, error?: string }>}
 */
async function resolveRoleFromBody(body, { requireRole = false } = {}) {
  if (body.roleId) {
    const roleDoc = await Role.findById(body.roleId);
    if (!roleDoc) {
      return { error: 'Selected role was not found.' };
    }
    return {
      role: authRoleFromCatalogName(roleDoc.name),
      assignedRole: roleDoc._id,
    };
  }

  if (body.role) {
    const role = String(body.role).trim();
    if (!ROLES.includes(role)) {
      return { error: `role must be one of: ${ROLES.join(', ')}.` };
    }
    return { role, assignedRole: null };
  }

  if (requireRole) {
    return { error: 'role or roleId is required.' };
  }

  return {};
}

module.exports = { authRoleFromCatalogName, resolveRoleFromBody };