const { User, ROLES } = require('../models/User');
const { resolveRoleFromBody } = require('../utils/roleAssignment');

function publicUser(doc) {
  return User.toPublicProfile(doc);
}

function canListUsers(actor) {
  return actor.role === 'admin' || actor.role === 'manager';
}

function listQueryForRole(actor) {
  if (actor.role === 'admin') return {};
  if (actor.role === 'manager') {
    return { role: { $in: ['manager', 'salesperson'] } };
  }
  return null;
}

function canAccessUser(actor, target) {
  if (actor.role === 'admin') return true;
  if (actor._id.equals(target._id)) return true;
  if (actor.role === 'manager') {
    return target.role === 'manager' || target.role === 'salesperson';
  }
  return false;
}

async function listUsers(req, res) {
  const query = listQueryForRole(req.auth.user);
  if (query === null) {
    res.status(403).json({ ok: false, message: 'You do not have permission to list users.' });
    return;
  }

  const users = await User.find(query)
    .sort({ createdAt: -1 })
    .populate('assignedRole', 'name permissions');
  res.json({ ok: true, users: users.map(publicUser) });
}

async function getUser(req, res) {
  const target = await User.findById(req.params.id).populate(
    'assignedRole',
    'name permissions',
  );
  if (!target) {
    res.status(404).json({ ok: false, message: 'User not found.' });
    return;
  }
  if (!canAccessUser(req.auth.user, target)) {
    res.status(403).json({ ok: false, message: 'You do not have permission to view this user.' });
    return;
  }
  res.json({ ok: true, user: publicUser(target) });
}

async function createUser(req, res) {
  const name = String(req.body.name ?? '').trim();
  const email = String(req.body.email ?? '')
    .trim()
    .toLowerCase();
  const password = String(req.body.password ?? '');
  const phone = String(req.body.phone ?? '').trim();
  const status = req.body.status === 'inactive' ? 'inactive' : 'active';

  if (!name || !email || !password) {
    res.status(400).json({ ok: false, message: 'Name, email, and password are required.' });
    return;
  }

  const resolved = await resolveRoleFromBody(req.body, { requireRole: true });
  if (resolved.error) {
    res.status(400).json({ ok: false, message: resolved.error });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ ok: false, message: 'Password must be at least 8 characters.' });
    return;
  }

  const existing = await User.findOne({ email });
  if (existing) {
    res.status(409).json({ ok: false, message: 'A user with this email already exists.' });
    return;
  }

  const user = await User.create({
    name,
    email,
    password,
    role: resolved.role,
    assignedRole: resolved.assignedRole ?? null,
    phone,
    status,
  });
  await user.populate('assignedRole', 'name permissions');

  res.status(201).json({ ok: true, user: publicUser(user) });
}

async function updateUser(req, res) {
  const target = await User.findById(req.params.id);
  if (!target) {
    res.status(404).json({ ok: false, message: 'User not found.' });
    return;
  }

  const name = req.body.name != null ? String(req.body.name).trim() : undefined;
  const email =
    req.body.email != null
      ? String(req.body.email)
          .trim()
          .toLowerCase()
      : undefined;
  const password = req.body.password != null ? String(req.body.password) : undefined;
  const phone = req.body.phone != null ? String(req.body.phone).trim() : undefined;
  const status = req.body.status;

  if (name !== undefined) target.name = name;
  if (email !== undefined) target.email = email;
  if (phone !== undefined) target.phone = phone;

  if (req.body.roleId != null || req.body.role != null) {
    const resolved = await resolveRoleFromBody(req.body, { requireRole: true });
    if (resolved.error) {
      res.status(400).json({ ok: false, message: resolved.error });
      return;
    }
    target.role = resolved.role;
    target.assignedRole = resolved.assignedRole ?? null;
  }
  if (status === 'active' || status === 'inactive') target.status = status;
  if (password !== undefined && password !== '') {
    if (password.length < 8) {
      res.status(400).json({ ok: false, message: 'Password must be at least 8 characters.' });
      return;
    }
    target.password = password;
  }

  if (email && email !== target.email) {
    const clash = await User.findOne({ email, _id: { $ne: target._id } });
    if (clash) {
      res.status(409).json({ ok: false, message: 'A user with this email already exists.' });
      return;
    }
  }

  await target.save();
  await target.populate('assignedRole', 'name permissions');
  res.json({ ok: true, user: publicUser(target) });
}

async function deleteUser(req, res) {
  const target = await User.findById(req.params.id);
  if (!target) {
    res.status(404).json({ ok: false, message: 'User not found.' });
    return;
  }
  if (req.auth.user._id.equals(target._id)) {
    res.status(400).json({ ok: false, message: 'You cannot delete your own account.' });
    return;
  }

  await target.deleteOne();
  res.json({ ok: true });
}

module.exports = {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  canListUsers,
};