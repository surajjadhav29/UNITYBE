const { LEAD_PRIORITIES } = require('../constants/leadEnums');

function parseArrayParam(value) {
  if (value == null || value === '') return [];
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  return String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function isSameCalendarDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function buildLeadListQuery(query, actorId) {
  const and = [];

  const q = String(query.q ?? '').trim();
  if (q) {
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    and.push({
      $or: [{ customerName: regex }, { mobile: regex }, { leadNumber: regex }],
    });
  }

  const sources = parseArrayParam(query.source ?? query.sources);
  if (sources.length) and.push({ source: { $in: sources } });

  const statuses = parseArrayParam(query.status ?? query.statuses);
  if (statuses.length) and.push({ status: { $in: statuses } });

  const priorities = parseArrayParam(query.priority ?? query.priorities);
  if (priorities.length) {
    const valid = priorities.filter((p) => LEAD_PRIORITIES.includes(p));
    if (valid.length) and.push({ priority: { $in: valid } });
  }

  const staffIds = parseArrayParam(query.assignedStaffId ?? query.staffIds);
  if (staffIds.length) {
    and.push({ assignedTo: { $in: staffIds } });
  }

  const tab = String(query.tab ?? '').trim();
  const now = new Date();
  if (tab === 'new') and.push({ status: 'New' });
  if (tab === 'my' && actorId) and.push({ assignedTo: actorId });
  if (tab === 'hot') and.push({ priority: 'Hot' });
  if (tab === 'won') and.push({ status: 'Won' });
  if (tab === 'lost') and.push({ status: 'Lost' });
  if (tab === 'due_today') {
    and.push({
      status: { $nin: ['Won', 'Lost'] },
      nextFollowUpAt: { $gte: startOfDay(now), $lte: endOfDay(now) },
    });
  }
  if (tab === 'overdue') {
    and.push({
      status: { $nin: ['Won', 'Lost'] },
      nextFollowUpAt: { $lt: startOfDay(now) },
    });
  }

  if (and.length === 0) return {};
  if (and.length === 1) return and[0];
  return { $and: and };
}

module.exports = { buildLeadListQuery, parseArrayParam, isSameCalendarDay };