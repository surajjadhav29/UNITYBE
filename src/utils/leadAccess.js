const { User } = require('../models/User');

async function teamMemberIds() {
  const users = await User.find({
    status: 'active',
    role: { $in: ['manager', 'salesperson'] },
  }).select('_id');
  return users.map((u) => u._id);
}

/**
 * Mongo filter for lead listing by actor role.
 * Admin: all. Manager: team (sales/manager assignees + unassigned). Salesperson: own only.
 */
async function listScopeFilter(actor) {
  if (actor.role === 'admin') return {};
  if (actor.role === 'manager') {
    const teamIds = await teamMemberIds();
    return {
      $or: [{ assignedTo: null }, { assignedTo: { $in: teamIds } }],
    };
  }
  if (actor.role === 'salesperson') {
    return { assignedTo: actor._id };
  }
  return { _id: { $exists: false } };
}

function canViewLead(actor, lead) {
  if (actor.role === 'admin') return true;
  if (actor.role === 'manager') {
    if (!lead.assignedTo) return true;
    const role =
      lead.assignedTo && typeof lead.assignedTo === 'object' ? lead.assignedTo.role : null;
    if (role === 'salesperson' || role === 'manager') return true;
    const assigneeId = lead.assignedTo?._id
      ? lead.assignedTo._id.toString()
      : lead.assignedTo?.toString();
    return assigneeId === actor._id.toString();
  }
  if (actor.role === 'salesperson') {
    const assigneeId = lead.assignedTo
      ? lead.assignedTo._id
        ? lead.assignedTo._id.toString()
        : lead.assignedTo.toString()
      : null;
    return assigneeId === actor._id.toString();
  }
  return false;
}

function canBulkAssign(actor) {
  return actor.role === 'admin' || actor.role === 'manager';
}

function canDeleteLeads(actor) {
  return actor.role === 'admin';
}

module.exports = {
  listScopeFilter,
  canViewLead,
  canBulkAssign,
  canDeleteLeads,
  teamMemberIds,
};