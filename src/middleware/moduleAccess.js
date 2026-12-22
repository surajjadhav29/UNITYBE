const { defaultModulesForAuthRole } = require('../constants/modules');

function modulesForUser(user) {
  const assigned = user.assignedRole;
  if (assigned && typeof assigned === 'object' && Array.isArray(assigned.permissions)) {
    return assigned.permissions;
  }
  return defaultModulesForAuthRole(user.role);
}

function userHasModule(user, moduleKey) {
  return modulesForUser(user).includes(moduleKey);
}

function requireAnyModule(...moduleKeys) {
  const required = moduleKeys.filter(Boolean);
  return (req, res, next) => {
    if (!req.auth?.user) {
      res.status(401).json({ ok: false, message: 'Authentication required.' });
      return;
    }
    const allowed = modulesForUser(req.auth.user);
    if (required.length === 0 || required.some((m) => allowed.includes(m))) {
      next();
      return;
    }
    res.status(403).json({
      ok: false,
      message: 'You do not have access to this module.',
    });
  };
}

function requireModule(moduleKey) {
  return requireAnyModule(moduleKey);
}

module.exports = {
  modulesForUser,
  userHasModule,
  requireModule,
  requireAnyModule,
};