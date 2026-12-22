const { verifyAccessToken } = require('../utils/jwt');
const { User } = require('../models/User');
const { asyncHandler } = require('../utils/asyncHandler');

function getBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

const authenticate = asyncHandler(async (req, res, next) => {
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ ok: false, message: 'Authentication required.' });
    return;
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    res.status(401).json({ ok: false, message: 'Invalid or expired token.' });
    return;
  }

  const userId = payload.sub ?? payload.id;
  const user = await User.findById(userId).populate('assignedRole', 'name permissions');
  if (!user || user.status !== 'active') {
    res.status(401).json({ ok: false, message: 'User not found or inactive.' });
    return;
  }

  req.auth = {
    tokenPayload: payload,
    user,
  };
  next();
});

function requireRole(...allowedRoles) {
  const allowed = new Set(allowedRoles);
  return (req, res, next) => {
    if (!req.auth?.user) {
      res.status(401).json({ ok: false, message: 'Authentication required.' });
      return;
    }
    if (!allowed.has(req.auth.user.role)) {
      res.status(403).json({ ok: false, message: 'You do not have permission for this action.' });
      return;
    }
    next();
  };
}

module.exports = { authenticate, requireRole, getBearerToken };