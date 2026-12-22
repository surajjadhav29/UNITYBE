const { Role, toPublicRole } = require('../models/Role');
const { normalizeModulePermissions } = require('../constants/modules');

function parsePermissionsInput(value) {
  const result = normalizeModulePermissions(value);
  if (result.error) return { error: result.error };
  return { permissions: result.permissions };
}

async function listRoles(_req, res) {
  const roles = await Role.find().sort({ name: 1 });
  res.json({ ok: true, roles: roles.map(toPublicRole) });
}

async function getRole(req, res) {
  const role = await Role.findById(req.params.id);
  if (!role) {
    res.status(404).json({ ok: false, message: 'Role not found.' });
    return;
  }
  res.json({ ok: true, role: toPublicRole(role) });
}

async function createRole(req, res) {
  const name = String(req.body.name ?? '')
    .trim()
    .toLowerCase();
  const parsedPerms = parsePermissionsInput(req.body.permissions);

  if (!name) {
    res.status(400).json({ ok: false, message: 'Role name is required.' });
    return;
  }
  if (parsedPerms.error) {
    res.status(400).json({ ok: false, message: parsedPerms.error });
    return;
  }
  const permissions = parsedPerms.permissions;

  const existing = await Role.findOne({ name });
  if (existing) {
    res.status(409).json({ ok: false, message: 'A role with this name already exists.' });
    return;
  }

  const role = await Role.create({ name, permissions });
  res.status(201).json({ ok: true, role: toPublicRole(role) });
}

async function updateRole(req, res) {
  const role = await Role.findById(req.params.id);
  if (!role) {
    res.status(404).json({ ok: false, message: 'Role not found.' });
    return;
  }

  if (req.body.name != null) {
    const name = String(req.body.name).trim().toLowerCase();
    if (!name) {
      res.status(400).json({ ok: false, message: 'Role name cannot be empty.' });
      return;
    }
    if (name !== role.name) {
      const clash = await Role.findOne({ name });
      if (clash) {
        res.status(409).json({ ok: false, message: 'A role with this name already exists.' });
        return;
      }
    }
    role.name = name;
  }

  if (req.body.permissions != null) {
    const parsedPerms = parsePermissionsInput(req.body.permissions);
    if (parsedPerms.error) {
      res.status(400).json({ ok: false, message: parsedPerms.error });
      return;
    }
    role.permissions = parsedPerms.permissions;
  }

  await role.save();
  res.json({ ok: true, role: toPublicRole(role) });
}

async function deleteRole(req, res) {
  const role = await Role.findById(req.params.id);
  if (!role) {
    res.status(404).json({ ok: false, message: 'Role not found.' });
    return;
  }
  await role.deleteOne();
  res.json({ ok: true, message: 'Role deleted.' });
}

module.exports = { listRoles, getRole, createRole, updateRole, deleteRole };